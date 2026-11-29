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
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.Iterator;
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

    private static class Resp { int code; String body; }

    private static Resp post(String url, String json) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setInstanceFollowRedirects(false);
        c.setConnectTimeout(15000);
        c.setReadTimeout(20000);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json");
        c.setRequestProperty("Origin", "https://www.icloud.com");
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
