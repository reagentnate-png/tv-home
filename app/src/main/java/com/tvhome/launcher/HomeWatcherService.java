package com.tvhome.launcher;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.view.accessibility.AccessibilityEvent;

/**
 * Fire OS won't let you pick a different default home screen, so this watches for
 * Amazon's home screen coming to the front (Home button, waking the TV, exiting an app)
 * and immediately brings TV Home up in its place.
 */
public class HomeWatcherService extends AccessibilityService {

    static final String AMAZON_HOME = "com.amazon.tv.launcher";

    /** When the user deliberately opens Amazon's home from our "Amazon Home" tile, leave it alone until then. */
    static volatile long allowAmazonUntil = 0;
    private long lastLaunch = 0;

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null || event.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        CharSequence pkg = event.getPackageName();
        if (pkg == null || !AMAZON_HOME.contentEquals(pkg)) return;

        long now = System.currentTimeMillis();
        if (now < allowAmazonUntil) return;
        if (now - lastLaunch < 800) return; // Amazon's home fires several events while drawing
        lastLaunch = now;

        Intent i = new Intent(this, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
                | Intent.FLAG_ACTIVITY_NO_ANIMATION);
        try { startActivity(i); } catch (Exception ignored) {}
    }

    @Override
    public void onInterrupt() { }
}
