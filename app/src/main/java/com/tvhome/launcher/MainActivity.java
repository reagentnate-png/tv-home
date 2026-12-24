package com.tvhome.launcher;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.os.Bundle;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.InputStream;

import org.json.JSONObject;

public class MainActivity extends Activity {

    static final String HOST = "tvhome.local";
    private WebView web;
    private AppRepo repo;
    private PhotoRepo photos;
    private LocalServer phonePage;
    private volatile String phoneState = "{}";
    private boolean pageReady = false;

    private final BroadcastReceiver packagesChanged = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { repo.invalidate(); callJs("window.tvRefresh && tvRefresh()"); }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        repo = new AppRepo(this);
        photos = new PhotoRepo(this);
        phonePage = new LocalServer(this, new LocalServer.Handler() {
            @Override public String state() { return phoneState; }
            @Override public void save(String json) { callJs("window.tvPhoneSave && tvPhoneSave(" + JSONObject.quote(json) + ")"); }
        });
        phonePage.start();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);

        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        web.addJavascriptInterface(new Bridge(), "TV");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                if (!HOST.equals(req.getUrl().getHost())) return null;
                return serve(req.getUrl().getPath());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !HOST.equals(req.getUrl().getHost()); // the home screen never navigates away
            }
            @Override
            public void onPageFinished(WebView view, String url) { pageReady = true; }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
        web.requestFocus();

        IntentFilter f = new IntentFilter();
        f.addAction(Intent.ACTION_PACKAGE_ADDED);
        f.addAction(Intent.ACTION_PACKAGE_REMOVED);
        f.addAction(Intent.ACTION_PACKAGE_CHANGED);
        f.addDataScheme("package");
        registerReceiver(packagesChanged, f);
    }

    private WebResourceResponse serve(String path) {
        try {
            if (path != null && path.startsWith("/icon/")) {
                byte[] png = repo.iconPng(path.substring(6));
                if (png == null) return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null);
                return new WebResourceResponse("image/png", null, new ByteArrayInputStream(png));
            }
            String name = (path == null || path.equals("/")) ? "index.html" : path.substring(1);
            InputStream in = getAssets().open(name);
            String mime = name.endsWith(".html") ? "text/html" : name.endsWith(".js") ? "application/javascript"
                    : name.endsWith(".css") ? "text/css" : name.endsWith(".png") ? "image/png" : "application/octet-stream";
            return new WebResourceResponse(mime, "utf-8", in);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        HomeWatcherService.allowAmazonUntil = 0; // back on our screen: Home button belongs to us again
        hideSystemUi();
        if (pageReady) callJs("window.tvResume && tvResume()");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // Pressing Home while already here jumps back to the first tile, like Apple TV
        if (pageReady) callJs("window.tvHome && tvHome()");
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (k == KeyEvent.KEYCODE_BACK || k == KeyEvent.KEYCODE_MENU) {
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
                callJs("window.tvKey && tvKey('" + (k == KeyEvent.KEYCODE_BACK ? "back" : "menu") + "')");
            }
            return true; // a home screen never closes itself
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    public void onBackPressed() { /* handled in dispatchKeyEvent */ }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(packagesChanged); } catch (Exception ignored) {}
        if (phonePage != null) phonePage.stop();
        web.destroy();
        super.onDestroy();
    }

    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    private void callJs(final String js) {
        if (web == null) return;
        web.post(() -> web.evaluateJavascript(js, null));
    }

    private void start(Intent i) {
        if (i == null) return;
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        try { startActivity(i); } catch (Exception ignored) {}
    }

    /** Methods the home screen page can call as TV.something(). */
    class Bridge {
        @JavascriptInterface public String getApps() { return repo.appsJson(); }

        @JavascriptInterface public void launch(String pkg) { runOnUiThread(() -> start(repo.launchIntent(pkg))); }

        @JavascriptInterface public void openSettings() { runOnUiThread(() -> start(new Intent(Settings.ACTION_SETTINGS))); }

        @JavascriptInterface public void openAmazonHome() {
            HomeWatcherService.allowAmazonUntil = System.currentTimeMillis() + 30 * 60 * 1000L;
            runOnUiThread(() -> {
                Intent i = getPackageManager().getLaunchIntentForPackage(HomeWatcherService.AMAZON_HOME);
                if (i == null) {
                    i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).setPackage(HomeWatcherService.AMAZON_HOME);
                }
                start(i);
            });
        }

        @JavascriptInterface public boolean isTakeoverOn() {
            String enabled = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            if (TextUtils.isEmpty(enabled)) return false;
            String me = new ComponentName(MainActivity.this, HomeWatcherService.class).flattenToString();
            String meShort = new ComponentName(MainActivity.this, HomeWatcherService.class).flattenToShortString();
            return enabled.contains(me) || enabled.contains(meShort);
        }

        @JavascriptInterface public void openAccessibilitySettings() {
            runOnUiThread(() -> start(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));
        }

        @JavascriptInterface public String defaultAlbum() { return BuildConfig.DEFAULT_ALBUM; }

        @JavascriptInterface public String getCachedPhotos(String token) { return photos.cached(token); }

        /** Fetches the album in the background, then calls tvPhotos(json) or tvPhotosError(message) in the page. */
        @JavascriptInterface public void loadPhotos(final String token) {
            new Thread(() -> {
                try {
                    String json = photos.fetch(token);
                    callJs("window.tvPhotos && tvPhotos(" + JSONObject.quote(json) + ")");
                } catch (Exception e) {
                    String msg = e.getMessage() == null ? "Couldn't reach iCloud." : e.getMessage();
                    if (e instanceof java.net.UnknownHostException || e instanceof java.net.SocketTimeoutException) msg = "Couldn't reach iCloud. Is the TV online?";
                    callJs("window.tvPhotosError && tvPhotosError(" + JSONObject.quote(msg) + ")");
                }
            }).start();
        }

        /** While on, the TV won't start Amazon's screensaver or go to sleep. The idle screen turns it off after the time you pick. */
        @JavascriptInterface public void keepAwake(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface public void showKeyboard() {
            runOnUiThread(() -> {
                web.requestFocus();
                InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
                if (imm != null) imm.showSoftInput(web, InputMethodManager.SHOW_IMPLICIT);
            });
        }

        /** Where the phone setup page is: {"ip":"192.168.1.57","port":8765,"pin":"1234"}. */
        @JavascriptInterface public String phoneInfo() {
            try { return new JSONObject().put("ip", LocalServer.lanAddress()).put("port", phonePage.port()).put("pin", phonePage.pin()).toString(); }
            catch (Exception e) { return "{}"; }
        }

        /** The page keeps the phone setup page's copy of its settings current. */
        @JavascriptInterface public void setPhoneState(String json) { phoneState = json == null ? "{}" : json; }

        /** Fetches weather and game scores for the page (only from these sites), then calls tvFetched(id, ok, text). */
        @JavascriptInterface public void fetchText(final String url, final String id) {
            new Thread(() -> {
                boolean ok = false; String text = "";
                try {
                    java.net.URL u = new java.net.URL(url);
                    String host = u.getHost();
                    if (!"https".equals(u.getProtocol()) || !(host.equals("api.open-meteo.com") || host.equals("geocoding-api.open-meteo.com") || host.equals("site.api.espn.com")))
                        throw new Exception("not allowed");
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) u.openConnection();
                    c.setConnectTimeout(12000); c.setReadTimeout(15000);
                    c.setRequestProperty("Accept", "application/json");
                    if (c.getResponseCode() == 200) {
                        java.io.InputStream in = c.getInputStream();
                        java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
                        while ((n = in.read(buf)) > 0 && b.size() < 4_000_000) b.write(buf, 0, n);
                        in.close(); text = b.toString("UTF-8"); ok = true;
                    }
                    c.disconnect();
                } catch (Exception ignored) {}
                callJs("window.tvFetched && tvFetched(" + JSONObject.quote(id) + "," + ok + "," + JSONObject.quote(text) + ")");
            }).start();
        }

        /** Opens a web page (like NORAD Tracks Santa) in the TV's browser. */
        @JavascriptInterface public void openUrl(final String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> start(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url))));
        }

        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
            catch (Exception e) { return "?"; }
        }
    }
}
