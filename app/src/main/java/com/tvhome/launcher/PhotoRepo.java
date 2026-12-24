package com.tvhome.launcher;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;

/**
 * Reads an iCloud Shared Album that has "Public Website" turned on.
 * Same two requests the iCloud album web page makes: the photo list, then download URLs.
 * Download URLs expire after a while, so the list is refreshed every so often.
 */
class PhotoRepo {
    private static final String PREFS = "photos";
    private final SharedPreferences prefs;

    PhotoRepo(Context c) { prefs = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** Last good result for this album: {"token","time","photos":[...]}, or "" if none. */
    String cached(String token) {
        if (token == null || !token.equals(prefs.getString("token", null))) return "";
        return prefs.getString("json", "");
    }

    /** Network call; run off the main thread. Returns the same shape as cached(). */
    String fetch(String token) throws Exception {
        if (token.startsWith("ck:")) return fetchShared(token);
        String host = "p23-sharedstreams.icloud.com";
        JSONObject stream = null;
        for (int attempt = 0; attempt < 3 && stream == null; attempt++) {
            Resp r = post("https://" + host + "/" + token + "/sharedstreams/webstream", "{\"streamCtag\":null}");
            JSONObject body = r.body.isEmpty() ? new JSONObject() : new JSONObject(r.body);
            if (body.has("X-Apple-MMe-Host")) { host = body.getString("X-Apple-MMe-Host"); continue; } // album lives on another server
            if (r.code == 404) throw new Exception("Album not found. Is Public Website turned on?");
            if (r.code >= 400) throw new Exception("iCloud answered " + r.code + ".");
            stream = body;
        }
        if (stream == null) throw new Exception("iCloud kept redirecting.");

        JSONArray photos = stream.optJSONArray("photos");
        if (photos == null) photos = new JSONArray();

        // Pick one good-size version of each photo (about 2K wide is plenty for a TV), skip videos.
        List<String> guids = new ArrayList<>();
        Map<String, JSONObject> meta = new HashMap<>();
        for (int i = 0; i < photos.length(); i++) {
            JSONObject p = photos.getJSONObject(i);
            if ("video".equalsIgnoreCase(p.optString("mediaAssetType"))) continue;
            JSONObject ders = p.optJSONObject("derivatives");
            if (ders == null) continue;
            String best = null; int bestScore = Integer.MIN_VALUE; int bw = 0, bh = 0;
            for (Iterator<String> it = ders.keys(); it.hasNext(); ) {
                String k = it.next();
                JSONObject d = ders.optJSONObject(k);
                if (d == null || !d.has("checksum")) continue;
                int w = d.optInt("width", parseIntSafe(k)), h = d.optInt("height", 0);
                int longSide = Math.max(w, h);
                if (longSide <= 0) continue;
                int score = longSide <= 2600 ? longSide : 2600 - (longSide - 2600); // closest to ~2K without going huge
                if (score > bestScore) { bestScore = score; best = d.getString("checksum"); bw = w; bh = h; }
            }
            if (best == null) continue;
            guids.add(p.getString("photoGuid"));
            JSONObject m = new JSONObject();
            m.put("date", isoToMillis(p.optString("dateCreated", p.optString("batchDateCreated", ""))));
            m.put("cap", p.optString("caption", ""));
            m.put("w", bw); m.put("h", bh);
            meta.put(best, m);
        }

        // Ask for download URLs in batches.
        JSONArray out = new JSONArray();
        for (int start = 0; start < guids.size(); start += 50) {
            JSONArray batch = new JSONArray();
            for (int j = start; j < Math.min(guids.size(), start + 50); j++) batch.put(guids.get(j));
            Resp r = post("https://" + host + "/" + token + "/sharedstreams/webasseturls",
                    new JSONObject().put("photoGuids", batch).toString());
            if (r.code >= 400) throw new Exception("iCloud answered " + r.code + " for photo links.");
            JSONObject items = new JSONObject(r.body).optJSONObject("items");
            if (items == null) continue;
            for (Iterator<String> it = items.keys(); it.hasNext(); ) {
                String checksum = it.next();
                JSONObject m = meta.get(checksum);
                if (m == null) continue;
                JSONObject loc = items.getJSONObject(checksum);
                JSONObject ph = new JSONObject(m.toString());
                ph.put("u", "https://" + loc.getString("url_location") + loc.getString("url_path"));
                out.put(ph);
            }
        }

        JSONObject result = new JSONObject();
        result.put("token", token);
        result.put("name", stream.optString("streamName", ""));
        result.put("time", System.currentTimeMillis());
        result.put("photos", out);
        String json = result.toString();
        if (out.length() > 0) prefs.edit().putString("token", token).putString("json", json).apply();
        return json;
    }


    // ---------- Current links: https://photos.icloud.com/shared/album/<id>, read through Apple's CloudKit ----------
    // Request flow follows the one documented in thewillwilson/kiosk-satellite-google-photos (Apache-2.0).
    private static final String CLOUDKIT = "https://ckdatabasews.icloud.com/database/1/com.apple.photos.cloud/production/";

    private String fetchShared(String token) throws Exception {
        String id = token.substring(3);
        String key = URLEncoder.encode(id, "UTF-8");
        // Ask Apple to find the album. Try the request the iCloud web page makes, then two small variations,
        // and keep Apple's own explanation if all of them fail.
        String[][] tries = {
            { CLOUDKIT + "public/records/resolve?remapEnums=true&getCurrentSyncToken=true&sharing_url_key=" + key, "https://www.icloud.com" },
            { CLOUDKIT + "public/records/resolve?remapEnums=true&getCurrentSyncToken=true&sharing_url_key=" + key, "https://photos.icloud.com" },
            { CLOUDKIT + "public/records/resolve?remapEnums=true&getCurrentSyncToken=true", "https://www.icloud.com" },
        };
        String resolveBody = new JSONObject().put("shortGUIDs", new JSONArray().put(new JSONObject().put("value", id).put("shouldFetchRootRecord", true))).toString();
        JSONObject album = null;
        String why = "";
        for (String[] t : tries) {
            Resp r = post(t[0], resolveBody, "text/plain", t[1]);
            JSONObject a = null;
            try {
                JSONArray results = new JSONObject(r.body).optJSONArray("results");
                a = results == null ? null : results.optJSONObject(0);
            } catch (Exception ignored) {}
            if (r.code == 200 && a != null && !a.has("serverErrorCode") && !a.optBoolean("requireAppleLogin", false)
                    && a.optJSONObject("anonymousPublicAccess") != null) { album = a; break; }
            // Remember the most specific explanation Apple gave.
            if (a != null && a.optBoolean("requireAppleLogin", false)) why = "Apple says this album needs an Apple sign-in, so it isn't shared with \u201cAnyone with the Link\u201d yet.";
            else if (a != null && a.has("serverErrorCode")) why = "Apple said: " + a.optString("serverErrorCode") + (a.optString("reason", "").isEmpty() ? "" : " (" + a.optString("reason") + ")");
            else if (why.isEmpty()) why = "Apple answered " + r.code + (a == null ? " without album details." : " but sent no public access for this album.");
        }
        if (album == null) throw new Exception(why.isEmpty() ? "Apple couldn't find this album." : why);
        JSONObject access = album.optJSONObject("anonymousPublicAccess");
        JSONObject zoneIn = album.optJSONObject("zoneID");
        String partition = access == null ? "" : access.optString("databasePartition", "");
        String accessToken = access == null ? "" : access.optString("token", "");
        if (accessToken.isEmpty() || zoneIn == null || zoneIn.optString("zoneName", "").isEmpty())
            throw new Exception("Album not found. Check that sharing is set to “Anyone with the Link.”");
        // Only ever send the access token to Apple's own database servers.
        if (!partition.matches("https://p[0-9]{1,4}-ckdatabasews\\.icloud\\.com(:443)?/?")) throw new Exception("Unexpected answer from iCloud.");
        JSONObject zone = new JSONObject().put("zoneName", zoneIn.getString("zoneName"));
        if (!zoneIn.optString("ownerRecordName", "").isEmpty()) zone.put("ownerRecordName", zoneIn.getString("ownerRecordName"));
        if (!zoneIn.optString("zoneType", "").isEmpty()) zone.put("zoneType", zoneIn.getString("zoneType"));
        String query = partition.replaceAll("(:443)?/?$", "") + "/database/1/com.apple.photos.cloud/production/shared/records/query"
                + "?remapEnums=true&getCurrentSyncToken=true&sharing_url_key=" + key
                + "&publicAccessAuthToken=" + URLEncoder.encode(accessToken, "UTF-8");

        // Each photo is a CPLAsset (with any edits) paired with a CPLMaster (the original's versions).
        Map<String, JSONObject> masters = new HashMap<>();
        Map<String, JSONObject> assets = new LinkedHashMap<>();
        String marker = null;
        for (int page = 0; page < 100; page++) {
            JSONObject q = new JSONObject()
                    .put("recordType", "CPLAssetAndMasterByAssetDateWithoutHiddenOrDeleted")
                    .put("filterBy", new JSONArray().put(new JSONObject().put("fieldName", "direction").put("comparator", "EQUALS")
                            .put("fieldValue", new JSONObject().put("value", "ASCENDING").put("type", "STRING"))));
            JSONObject body = new JSONObject().put("query", q).put("zoneID", zone).put("resultsLimit", 100);
            if (marker != null) body.put("continuationMarker", marker);
            Resp pr = post(query, body.toString(), "text/plain");
            if (pr.code != 200) throw new Exception("Apple answered " + pr.code + " while listing photos" + snippet(pr.body));
            JSONObject reply = new JSONObject(pr.body);
            JSONArray records = reply.optJSONArray("records");
            if (records == null) throw new Exception("Unexpected answer from iCloud.");
            for (int i = 0; i < records.length(); i++) {
                JSONObject rec = records.optJSONObject(i);
                if (rec == null) continue;
                String name = rec.optString("recordName", "");
                JSONObject fields = rec.optJSONObject("fields");
                if (name.isEmpty() || fields == null) continue;
                if ("CPLMaster".equals(rec.optString("recordType"))) masters.put(name, fields);
                else if ("CPLAsset".equals(rec.optString("recordType"))) assets.put(name, fields);
            }
            String next = reply.optString("continuationMarker", "");
            if (next.isEmpty() || next.equals(marker)) break;
            marker = next;
        }

        JSONArray out = new JSONArray();
        for (Map.Entry<String, JSONObject> a : assets.entrySet()) {
            JSONObject af = a.getValue();
            JSONObject ref = val(af, "masterRef") instanceof JSONObject ? (JSONObject) val(af, "masterRef") : null;
            JSONObject master = ref == null ? null : masters.get(ref.optString("recordName", ""));
            if (master == null || isVideo(master) || isVideo(af)) continue;
            JSONObject v = pickVersion(af);          // edited photos carry their edited versions on the asset
            if (v == null) v = pickVersion(master);
            if (v == null) continue;
            Object taken = val(af, "assetDate");
            v.put("date", taken instanceof Number ? ((Number) taken).longValue() : 0L);
            v.put("cap", "");
            out.put(v);
        }

        JSONObject result = new JSONObject();
        result.put("token", token);
        result.put("name", "");
        result.put("time", System.currentTimeMillis());
        result.put("photos", out);
        String json = result.toString();
        if (out.length() > 0) prefs.edit().putString("token", token).putString("json", json).apply();
        return json;
    }

    /** The smallest JPEG version that still fills a 1080p TV, or the largest there is. */
    private static JSONObject pickVersion(JSONObject fields) {
        JSONObject best = null; int bestEdge = 0; JSONObject largest = null; int largestEdge = -1;
        for (Iterator<String> it = fields.keys(); it.hasNext(); ) {
            String k = it.next();
            if (!k.startsWith("res") || !k.endsWith("Res") || k.toLowerCase(Locale.US).contains("vid")) continue;
            String prefix = k.substring(0, k.length() - 3);
            if (!"public.jpeg".equals(String.valueOf(val(fields, prefix + "FileType")))) continue;
            Object res = val(fields, k);
            if (!(res instanceof JSONObject)) continue;
            String url = ((JSONObject) res).optString("downloadURL", "").replace("${f}", "photo.jpg");
            if (!url.startsWith("https://") || !hostOf(url).endsWith("icloud-content.com")) continue;
            int w = num(val(fields, prefix + "Width")), h = num(val(fields, prefix + "Height")), edge = Math.max(w, h);
            JSONObject v;
            try { v = new JSONObject().put("u", url).put("w", w).put("h", h); } catch (Exception e) { continue; }
            if (edge > largestEdge) { largest = v; largestEdge = edge; }
            if (edge >= 1920 && (best == null || edge < bestEdge)) { best = v; bestEdge = edge; }
        }
        return best != null ? best : largest;
    }

    private static boolean isVideo(JSONObject fields) {
        String t = String.valueOf(val(fields, "itemType")).toLowerCase(Locale.US);
        return t.contains("movie") || t.contains("video") || t.contains("mpeg");
    }

    private static Object val(JSONObject fields, String key) {
        JSONObject f = fields.optJSONObject(key);
        return f == null ? null : f.opt("value");
    }

    private static int num(Object o) {
        if (o instanceof Number) return ((Number) o).intValue();
        try { return Integer.parseInt(String.valueOf(o)); } catch (Exception e) { return 0; }
    }

    private static String hostOf(String url) {
        try { return new URL(url).getHost(); } catch (Exception e) { return ""; }
    }

    private static class Resp { int code; String body; }

    private static Resp post(String url, String json) throws Exception { return post(url, json, "application/json"); }

    private static Resp post(String url, String json, String contentType) throws Exception { return post(url, json, contentType, "https://www.icloud.com"); }

    /** Apple's short error code from a reply, for messages on screen. */
    private static String snippet(String body) {
        try {
            JSONObject o = new JSONObject(body);
            String c = o.optString("serverErrorCode", ""), r = o.optString("reason", "");
            if (!c.isEmpty()) return ": " + c + (r.isEmpty() ? "" : " (" + r + ")") + ".";
        } catch (Exception ignored) {}
        return ".";
    }

    private static Resp post(String url, String json, String contentType, String origin) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setInstanceFollowRedirects(false);
        c.setConnectTimeout(15000);
        c.setReadTimeout(20000);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", contentType);
        c.setRequestProperty("Origin", origin);
        c.setRequestProperty("Accept", "application/json");
        try (OutputStream os = c.getOutputStream()) { os.write(json.getBytes("UTF-8")); }
        Resp r = new Resp();
        r.code = c.getResponseCode();
        InputStream in = r.code >= 400 ? c.getErrorStream() : c.getInputStream();
        r.body = in == null ? "" : readAll(in);
        c.disconnect();
        return r;
    }

    private static String readAll(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[8192]; int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        in.close();
        return b.toString("UTF-8");
    }

    private static long isoToMillis(String s) {
        if (s == null || s.isEmpty()) return 0;
        String[] fmts = { "yyyy-MM-dd'T'HH:mm:ss'Z'", "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'" };
        for (String f : fmts) {
            try {
                SimpleDateFormat sdf = new SimpleDateFormat(f, Locale.US);
                sdf.setTimeZone(TimeZone.getTimeZone("UTC"));
                Date d = sdf.parse(s);
                if (d != null) return d.getTime();
            } catch (Exception ignored) {}
        }
        return 0;
    }

    private static int parseIntSafe(String s) { try { return Integer.parseInt(s); } catch (Exception e) { return 0; } }
}
