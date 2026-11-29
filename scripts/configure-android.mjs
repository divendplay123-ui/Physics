import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');

if (!fs.existsSync(androidDir)) {
  console.error('android/ directory not found. Run `npx cap add android` first.');
  process.exit(1);
}

const javaPkgDir = path.join(
  androidDir,
  'app',
  'src',
  'main',
  'java',
  'ru',
  'fizkollok',
  'app'
);
fs.mkdirSync(javaPkgDir, { recursive: true });

// 1. Native Capacitor plugin for dynamic system bar color & icon contrast
const appThemeBarsPluginJava = `package ru.fizkollok.app;

import android.app.Activity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppThemeBars")
public class AppThemeBarsPlugin extends Plugin {

    @PluginMethod
    public void setBarTheme(PluginCall call) {
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        String defaultColor = dark ? "#0F172A" : "#FFFFFF";
        String color = call.getString("color", defaultColor);
        if (color == null || color.isEmpty()) {
            color = defaultColor;
        }

        final String resolvedColor = color;
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }

        activity.runOnUiThread(() -> {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).saveAndApplyBarTheme(dark, resolvedColor);
            } else {
                MainActivity.applyBarTheme(activity, dark, resolvedColor);
            }
            call.resolve();
        });
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'AppThemeBarsPlugin.java'), appThemeBarsPluginJava, 'utf8');

// 2. MainActivity: registers AppThemeBarsPlugin, restores saved bar theme on cold start,
//    and re-applies after Capacitor's SystemBars plugin runs on create/resume/config changes.
const mainActivityJava = `package ru.fizkollok.app;

import android.app.Activity;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final String PREFS_NAME = "fizkollok_bar_theme";
    private static final String KEY_DARK = "dark";
    private static final String KEY_COLOR = "color";

    private boolean currentDark = false;
    private String currentColor = "#FFFFFF";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppThemeBarsPlugin.class);
        super.onCreate(savedInstanceState);

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        currentDark = prefs.getBoolean(KEY_DARK, false);
        currentColor = prefs.getString(KEY_COLOR, currentDark ? "#0F172A" : "#FFFFFF");

        scheduleApplyBarTheme();
    }

    @Override
    public void onResume() {
        super.onResume();
        scheduleApplyBarTheme();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        scheduleApplyBarTheme();
    }

    public void saveAndApplyBarTheme(boolean dark, String colorHex) {
        currentDark = dark;
        currentColor = colorHex;

        getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_DARK, dark)
            .putString(KEY_COLOR, colorHex)
            .apply();

        applyBarTheme(this, currentDark, currentColor);
        if (bridge != null && bridge.getWebView() != null) {
            try {
                bridge.getWebView().setBackgroundColor(Color.parseColor(currentColor));
            } catch (IllegalArgumentException ignored) {
                // ignore malformed color
            }
        }
    }

    private void scheduleApplyBarTheme() {
        applyBarTheme(this, currentDark, currentColor);
        View decor = getWindow().getDecorView();
        decor.post(() -> {
            applyBarTheme(this, currentDark, currentColor);
            if (bridge != null && bridge.getWebView() != null) {
                try {
                    bridge.getWebView().setBackgroundColor(Color.parseColor(currentColor));
                } catch (IllegalArgumentException ignored) {
                    // ignore malformed color
                }
            }
        });
    }

    @SuppressWarnings("deprecation")
    public static void applyBarTheme(Activity activity, boolean dark, String colorHex) {
        if (activity == null) {
            return;
        }
        int barColor;
        try {
            barColor = Color.parseColor(colorHex);
        } catch (IllegalArgumentException ex) {
            barColor = dark ? Color.parseColor("#0F172A") : Color.WHITE;
        }

        Window window = activity.getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
        window.getDecorView().setBackgroundColor(barColor);
        window.setStatusBarColor(barColor);
        window.setNavigationBarColor(barColor);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!dark);
            controller.setAppearanceLightNavigationBars(!dark);
        }
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'MainActivity.java'), mainActivityJava, 'utf8');

// 3. Configure Android styles for clean system bar background (light & night themes)
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
const valuesDir = path.join(resDir, 'values');
const valuesNightDir = path.join(resDir, 'values-night');
fs.mkdirSync(valuesDir, { recursive: true });
fs.mkdirSync(valuesNightDir, { recursive: true });

const lightStylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">#FFFFFF</item>
        <item name="android:statusBarColor">#FFFFFF</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="android:windowBackground">#F6F8FB</item>
    </style>
</resources>
`;

const nightStylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">#0F172A</item>
        <item name="android:statusBarColor">#0F172A</item>
        <item name="android:navigationBarColor">#0F172A</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="android:windowBackground">#0B1120</item>
    </style>
</resources>
`;

fs.writeFileSync(path.join(valuesDir, 'styles.xml'), lightStylesXml, 'utf8');
fs.writeFileSync(path.join(valuesNightDir, 'styles.xml'), nightStylesXml, 'utf8');

// 4. Copy app launcher icons into Android mipmap densities
const anydpiDir = path.join(resDir, 'mipmap-anydpi-v26');
if (fs.existsSync(anydpiDir)) {
  fs.rmSync(anydpiDir, { recursive: true, force: true });
}

const iconSrc = path.join(rootDir, 'public', 'pwa-192x192.png');
const roundIconSrc = path.join(rootDir, 'public', 'pwa-maskable-512x512.png');
const densities = [
  'mipmap-mdpi',
  'mipmap-hdpi',
  'mipmap-xhdpi',
  'mipmap-xxhdpi',
  'mipmap-xxxhdpi',
];

for (const density of densities) {
  const targetDir = path.join(resDir, density);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher.png'));
  fs.copyFileSync(roundIconSrc, path.join(targetDir, 'ic_launcher_round.png'));
}

console.log('Configured Android MainActivity, AppThemeBarsPlugin, styles, and launcher icons.');
