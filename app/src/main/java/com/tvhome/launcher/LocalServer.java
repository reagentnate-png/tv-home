package com.tvhome.launcher;

import android.content.Context;
import android.content.SharedPreferences;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.security.SecureRandom;
import java.util.Collections;
import java.util.Locale;

/**
 * A tiny web page the TV serves on your home Wi-Fi, so settings can be typed on a phone or computer
 * instead of with the remote. Every request that reads or changes anything needs the PIN shown on the TV.
 * Nothing here is reachable from the internet; it only answers devices on the same network.
 */
class LocalServer {
    interface Handler {
        /** The page's current settings as JSON (already filtered to what the phone page needs). */
        String state();
        /** New settings from the phone page, as JSON. */
        void save(String json);
    }

    private final Context ctx;
    private final Handler handler;
    private final String pin;
    private ServerSocket server;
    private volatile boolean running;
    private int port = 0;
    private int badPins = 0;
    private long lockedUntil = 0;

    LocalServer(Context c, Handler h) {
        ctx = c; handler = h;
        SharedPreferences p = c.getSharedPreferences("phone", Context.MODE_PRIVATE);
        String saved = p.getString("pin", null);
        if (saved == null) {
            saved = String.format(Locale.US, "%04d", new SecureRandom().nextInt(10000));
            p.edit().putString("pin", saved).apply();
        }
        pin = saved;
    }

    void start() {
        if (running) return;
        for (int tryPort = 8765; tryPort < 8775 && server == null; tryPort++) {
            try { server = new ServerSocket(tryPort); port = tryPort; } catch (Exception ignored) {}
        }
        if (server == null) return;
        running = true;
        Thread t = new Thread(() -> {
            while (running) {
                try {
                    final Socket s = server.accept();
                    new Thread(() -> serve(s)).start();
                } catch (Exception e) { if (!running) break; }
            }
        }, "tvhome-phone-page");
        t.setDaemon(true);
        t.start();
    }

    void stop() {
        running = false;
        try { if (server != null) server.close(); } catch (Exception ignored) {}
        server = null;
    }

    String pin() { return pin; }
    int port() { return port; }

    /** The TV's address on the home network, like 192.168.1.57. */
    static String lanAddress() {
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) return a.getHostAddress();
                }
            }
        } catch (Exception ignored) {}
        return "";
    }

    private void serve(Socket s) {
        try {
            s.setSoTimeout(15000);
            // Only answer devices on the same private network.
            InetAddress from = s.getInetAddress();
            if (!(from.isSiteLocalAddress() || from.isLoopbackAddress() || from.isLinkLocalAddress())) { s.close(); return; }
            InputStream in = s.getInputStream();
            String head = readHead(in);
            if (head == null) { s.close(); return; }
            String[] lines = head.split("\r\n");
            String[] req = lines[0].split(" ");
            if (req.length < 2) { s.close(); return; }
            String method = req[0], path = req[1];
            int len = 0; String givenPin = "";
            for (String l : lines) {
                int c = l.indexOf(':'); if (c < 0) continue;
                String k = l.substring(0, c).trim().toLowerCase(Locale.US), v = l.substring(c + 1).trim();
                if (k.equals("content-length")) len = Math.min(Integer.parseInt(v), 3_000_000);
                if (k.equals("x-pin")) givenPin = v;
            }
            String body = len > 0 ? readBody(in, len) : "";
            OutputStream out = s.getOutputStream();

            if (method.equals("GET") && (path.equals("/") || path.startsWith("/?"))) {
                send(out, 200, "text/html; charset=utf-8", asset("phone.html"));
            } else if (path.startsWith("/api/")) {
                long now = System.currentTimeMillis();
                if (now < lockedUntil) { send(out, 429, "application/json", "{\"error\":\"Too many wrong PINs. Try again in a few minutes.\"}"); }
                else if (!pin.equals(givenPin)) {
                    if (++badPins >= 8) { lockedUntil = now + 5 * 60 * 1000; badPins = 0; }
                    send(out, 403, "application/json", "{\"error\":\"That PIN doesn't match the one on the TV.\"}");
                } else {
                    badPins = 0;
                    if (method.equals("GET") && path.equals("/api/state")) send(out, 200, "application/json", handler.state());
                    else if (method.equals("POST") && path.equals("/api/save")) { handler.save(body); send(out, 200, "application/json", "{\"ok\":true}"); }
                    else send(out, 404, "application/json", "{\"error\":\"Not found\"}");
                }
            } else {
                send(out, 404, "text/plain", "Not found");
            }
            s.close();
        } catch (Exception e) {
            try { s.close(); } catch (Exception ignored) {}
        }
    }

    private String asset(String name) {
        try (InputStream in = ctx.getAssets().open(name)) {
            ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
            return b.toString("UTF-8");
        } catch (Exception e) { return "Missing page"; }
    }

    private static String readHead(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int c, state = 0;
        while ((c = in.read()) != -1) {
            b.write(c);
            state = (c == '\r' && (state == 0 || state == 2)) ? state + 1 : (c == '\n' && (state == 1 || state == 3)) ? state + 1 : 0;
            if (state == 4) return b.toString("UTF-8");
            if (b.size() > 16384) return null;
        }
        return null;
    }

    private static String readBody(InputStream in, int len) throws Exception {
        byte[] buf = new byte[len]; int got = 0, n;
        while (got < len && (n = in.read(buf, got, len - got)) > 0) got += n;
        return new String(buf, 0, got, "UTF-8");
    }

    private static void send(OutputStream out, int code, String type, String body) throws Exception {
        byte[] b = body.getBytes("UTF-8");
        String status = code == 200 ? "OK" : code == 403 ? "Forbidden" : code == 404 ? "Not Found" : code == 429 ? "Too Many Requests" : "Error";
        String h = "HTTP/1.1 " + code + " " + status + "\r\nContent-Type: " + type + "\r\nContent-Length: " + b.length
                + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
        out.write(h.getBytes("UTF-8")); out.write(b); out.flush();
    }
}
