package com.tvhome.launcher;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashMap;
import java.util.Map;

/** Runs the TV app's own PhotoRepo against the album and prints only counts and sizes. */
public class RunPhotoRepo {
    public static void main(String[] a) throws Exception {
        String link = System.getenv("ALBUM");
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("/shared/album/([A-Za-z0-9_-]{8,200})").matcher(link == null ? "" : link);
        if (!m.find()) { System.out.println("Album secret is not a photos.icloud.com/shared/album link."); return; }
        final Map<String, String> store = new HashMap<>();
        Context ctx = new Context() {
            public SharedPreferences getSharedPreferences(String n, int mode) {
                return new SharedPreferences() {
                    public String getString(String k, String d) { return store.getOrDefault(k, d); }
                    public Editor edit() {
                        return new Editor() {
                            public Editor putString(String k, String v) { store.put(k, v); return this; }
                            public void apply() {}
                        };
                    }
                };
            }
        };
        try {
            String json = new PhotoRepo(ctx).fetch("ck:" + m.group(1));
            JSONArray p = new JSONObject(json).getJSONArray("photos");
            System.out.println("App code result: " + p.length() + " photos");
            for (int i = 0; i < Math.min(3, p.length()); i++) {
                JSONObject o = p.getJSONObject(i);
                System.out.println("  photo " + (i + 1) + ": " + o.optInt("w") + "x" + o.optInt("h") + ", has date: " + (o.optLong("date") > 0));
            }
        } catch (Exception e) {
            System.out.println("App code error: " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }
}
