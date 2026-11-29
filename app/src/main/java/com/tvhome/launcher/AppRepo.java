package com.tvhome.launcher;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Finds installed TV apps, their banners/icons, and how to launch them. */
class AppRepo {
    private final Context ctx;
    private final PackageManager pm;
    private final Map<String, byte[]> pngCache = new HashMap<>();
    private final Map<String, Boolean> hasBanner = new HashMap<>();
    private final Map<String, String> colorCache = new HashMap<>();
    private Map<String, ResolveInfo> apps;

    AppRepo(Context c) { ctx = c; pm = c.getPackageManager(); }

    synchronized void invalidate() { apps = null; pngCache.clear(); hasBanner.clear(); colorCache.clear(); }

    private synchronized Map<String, ResolveInfo> apps() {
        if (apps != null) return apps;
        Map<String, ResolveInfo> out = new LinkedHashMap<>();
        addAll(out, Intent.CATEGORY_LEANBACK_LAUNCHER);   // TV apps first, they carry proper banners
        addAll(out, Intent.CATEGORY_LAUNCHER);
        out.remove(ctx.getPackageName());
        out.remove(HomeWatcherService.AMAZON_HOME);
        apps = out;
        return out;
    }

    private void addAll(Map<String, ResolveInfo> out, String category) {
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(category);
        List<ResolveInfo> list = pm.queryIntentActivities(i, 0);
        for (ResolveInfo ri : list) {
            String pkg = ri.activityInfo.packageName;
            if (!out.containsKey(pkg)) out.put(pkg, ri);
        }
    }

    String appsJson() {
        JSONArray arr = new JSONArray();
        for (Map.Entry<String, ResolveInfo> e : apps().entrySet()) {
            try {
                String pkg = e.getKey();
                iconPng(pkg); // warms banner + color
                JSONObject o = new JSONObject();
                o.put("pkg", pkg);
                o.put("name", String.valueOf(e.getValue().loadLabel(pm)));
                o.put("banner", Boolean.TRUE.equals(hasBanner.get(pkg)));
                o.put("color", colorCache.containsKey(pkg) ? colorCache.get(pkg) : "#333333");
                arr.put(o);
            } catch (Exception ignored) {}
        }
        return arr.toString();
    }

    Intent launchIntent(String pkg) {
        Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
        if (i == null) i = pm.getLaunchIntentForPackage(pkg);
        return i;
    }

    synchronized byte[] iconPng(String pkg) {
        if (pngCache.containsKey(pkg)) return pngCache.get(pkg);
        ResolveInfo ri = apps().get(pkg);
        if (ri == null) return null;
        Drawable d = null;
        boolean banner = false;
        try { d = ri.activityInfo.loadBanner(pm); } catch (Exception ignored) {}
        if (d == null) try { d = ri.activityInfo.applicationInfo.loadBanner(pm); } catch (Exception ignored) {}
        if (d != null) banner = true;
        else d = ri.loadIcon(pm);
        Bitmap bmp = toBitmap(d, banner ? 320 : 192, banner ? 180 : 192);
        if (bmp == null) return null;
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        bmp.compress(Bitmap.CompressFormat.PNG, 100, bos);
        byte[] bytes = bos.toByteArray();
        pngCache.put(pkg, bytes);
        hasBanner.put(pkg, banner);
        colorCache.put(pkg, averageColor(bmp));
        return bytes;
    }

    private static Bitmap toBitmap(Drawable d, int fw, int fh) {
        if (d == null) return null;
        if (d instanceof BitmapDrawable && ((BitmapDrawable) d).getBitmap() != null) return ((BitmapDrawable) d).getBitmap();
        int w = d.getIntrinsicWidth() > 0 ? d.getIntrinsicWidth() : fw;
        int h = d.getIntrinsicHeight() > 0 ? d.getIntrinsicHeight() : fh;
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        d.setBounds(0, 0, w, h);
        d.draw(c);
        return b;
    }

    /** Average of the non-transparent pixels, used to tint the background behind the focused tile. */
    private static String averageColor(Bitmap src) {
        Bitmap s = Bitmap.createScaledBitmap(src, 24, 24, true);
        long r = 0, g = 0, b = 0, n = 0;
        for (int y = 0; y < 24; y++) for (int x = 0; x < 24; x++) {
            int p = s.getPixel(x, y);
            if ((p >>> 24) < 128) continue;
            r += (p >> 16) & 255; g += (p >> 8) & 255; b += p & 255; n++;
        }
        if (n == 0) return "#333333";
        return String.format("#%02x%02x%02x", r / n, g / n, b / n);
    }
}
