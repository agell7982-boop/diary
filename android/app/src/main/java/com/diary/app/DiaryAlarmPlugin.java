package com.diary.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "DiaryAlarm")
public class DiaryAlarmPlugin extends Plugin {
    public static final String PREFS_NAME = "diary_alarm_prefs";
    public static final String CUSTOM_AUDIO_FILE = "custom_alarm_sound";
    private static final String KEY_ALARMS_JSON = "alarms_json";
    private static final String KEY_PREV_IDS = "prev_alarm_ids";
    private static final String KEY_FIRED_LIST = "fired_list_json";

    private static volatile boolean appForeground = false;
    private static volatile DiaryAlarmPlugin activeInstance = null;
    private static volatile String pendingInstallApkPath = null;
    private static volatile boolean downloadInProgress = false;

    public static void setAppForeground(boolean fg) {
        appForeground = fg;
    }

    public static boolean isAppForeground() {
        return appForeground && activeInstance != null;
    }

    public static void notifyForegroundAlarm(String key, String title, String body, boolean isDailyRoutine) {
        DiaryAlarmPlugin inst = activeInstance;
        if (inst == null) return;
        JSObject data = new JSObject();
        data.put("key", key != null ? key : "");
        data.put("title", title != null ? title : "");
        data.put("body", body != null ? body : "");
        data.put("isDailyRoutine", isDailyRoutine);
        inst.notifyListeners("alarmFired", data);
    }

    public static void notifyNotificationTapped(String key, String title, String body, boolean isDailyRoutine) {
        DiaryAlarmPlugin inst = activeInstance;
        if (inst == null) return;
        JSObject data = new JSObject();
        data.put("key", key != null ? key : "");
        data.put("title", title != null ? title : "");
        data.put("body", body != null ? body : "");
        data.put("isDailyRoutine", isDailyRoutine);
        inst.notifyListeners("alarmTapped", data);
    }

    public static synchronized void recordFiredKey(Context ctx, String key, String title, String body, boolean isDailyRoutine) {
        try {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString(KEY_FIRED_LIST, "[]");
            JSONArray arr = new JSONArray(raw);
            JSONArray next = new JSONArray();
            long cutoff = System.currentTimeMillis() - 7L * 86400000L;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o != null && o.optLong("at", 0) >= cutoff) {
                    next.put(o);
                }
            }
            JSONObject item = new JSONObject();
            item.put("key", key != null ? key : "");
            item.put("title", title != null ? title : "");
            item.put("body", body != null ? body : "");
            item.put("isDailyRoutine", isDailyRoutine);
            item.put("at", System.currentTimeMillis());
            next.put(item);
            prefs.edit().putString(KEY_FIRED_LIST, next.toString()).apply();
        } catch (Exception ignored) {}
    }

    @Override
    public void load() {
        activeInstance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (activeInstance == this) {
            activeInstance = null;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void saveCustomAudio(PluginCall call) {
        String base64 = call.getString("base64", "");
        String name = call.getString("name", "");
        if (base64 == null || base64.isEmpty()) {
            call.reject("Empty audio data");
            return;
        }
        try {
            int commaIdx = base64.indexOf(',');
            String pureBase64 = commaIdx >= 0 ? base64.substring(commaIdx + 1) : base64;
            byte[] bytes = Base64.decode(pureBase64, Base64.DEFAULT);
            File outFile = new File(getContext().getFilesDir(), CUSTOM_AUDIO_FILE);
            try (FileOutputStream fos = new FileOutputStream(outFile, false)) {
                fos.write(bytes);
                fos.flush();
            }
            SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString("customAudioName", name != null ? name : "").apply();

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("bytes", bytes.length);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to save custom audio: " + e.getMessage());
        }
    }

    @PluginMethod
    public void clearCustomAudio(PluginCall call) {
        try {
            File outFile = new File(getContext().getFilesDir(), CUSTOM_AUDIO_FILE);
            if (outFile.exists()) {
                outFile.delete();
            }
            SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().remove("customAudioName").apply();
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to clear custom audio: " + e.getMessage());
        }
    }

    @PluginMethod
    public void setSoundConfig(PluginCall call) {
        String soundType = call.getString("soundType", "chime");
        int volume = call.getInt("volume", 80);
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putString("soundType", soundType != null ? soundType : "chime")
                .putInt("volume", Math.max(0, Math.min(100, volume)))
                .apply();
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncAlarms(PluginCall call) {
        try {
            JSArray alarms = call.getArray("alarms");
            String soundType = call.getString("soundType", "chime");
            int volume = call.getInt("volume", 80);
            boolean enabled = call.getBoolean("enabled", true);

            Context ctx = getContext();
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String alarmsStr = alarms != null ? alarms.toString() : "[]";

            prefs.edit()
                    .putString("soundType", soundType != null ? soundType : "chime")
                    .putInt("volume", Math.max(0, Math.min(100, volume)))
                    .putBoolean("enabled", enabled)
                    .putString(KEY_ALARMS_JSON, alarmsStr)
                    .apply();

            int count = scheduleFromPrefs(ctx);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("scheduledCount", count);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to sync alarms: " + e.getMessage());
        }
    }

    @PluginMethod
    public void testNativeAlarm(PluginCall call) {
        try {
            int delaySec = call.getInt("delaySec", 5);
            String soundType = call.getString("soundType", "chime");
            int volume = call.getInt("volume", 80);
            Context ctx = getContext();

            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                    .putString("soundType", soundType != null ? soundType : "chime")
                    .putInt("volume", Math.max(0, Math.min(100, volume)))
                    .apply();

            long triggerAt = System.currentTimeMillis() + Math.max(1, delaySec) * 1000L;
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) {
                call.reject("AlarmManager unavailable");
                return;
            }

            int testId = 999999;
            Intent intent = new Intent(ctx, AlarmReceiver.class);
            intent.setAction(AlarmReceiver.ACTION_FIRE_ALARM);
            intent.putExtra("alarmId", testId);
            intent.putExtra("key", "test_native_" + triggerAt);
            intent.putExtra("title", "[다이어리 알람 테스트] 🔔");
            intent.putExtra("body", "화면이 꺼진 상태에서도 선택한 알람 소리로 정상 도착했어요!");
            intent.putExtra("isDailyRoutine", false);

            PendingIntent pi = PendingIntent.getBroadcast(
                    ctx,
                    testId,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            scheduleSingleAlarm(ctx, am, triggerAt, testId, pi);

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("triggerAt", triggerAt);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Test alarm error: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stopAlarm(PluginCall call) {
        try {
            Context ctx = getContext();
            Intent stopIntent = new Intent(ctx, AlarmRingService.class);
            stopIntent.setAction(AlarmRingService.ACTION_STOP);
            ctx.startService(stopIntent);
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumeFiredAlarms(PluginCall call) {
        try {
            SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString(KEY_FIRED_LIST, "[]");
            prefs.edit().putString(KEY_FIRED_LIST, "[]").apply();
            JSObject ret = new JSObject();
            ret.put("items", new JSArray(raw));
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("items", new JSArray());
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void getNativeStatus(PluginCall call) {
        Context ctx = getContext();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
        AudioManager aud = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);

        boolean canExact = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && am != null) {
            canExact = am.canScheduleExactAlarms();
        }
        boolean ignoringBattery = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && pm != null) {
            ignoringBattery = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        }
        boolean notiEnabled = NotificationManagerCompat.from(ctx).areNotificationsEnabled();
        File customFile = new File(ctx.getFilesDir(), CUSTOM_AUDIO_FILE);
        int alarmStreamVol = aud != null ? aud.getStreamVolume(AudioManager.STREAM_ALARM) : 1;

        JSObject ret = new JSObject();
        ret.put("canScheduleExactAlarms", canExact);
        ret.put("ignoringBatteryOptimizations", ignoringBattery);
        ret.put("notificationsEnabled", notiEnabled);
        ret.put("hasCustomAudioFile", customFile.exists() && customFile.length() > 0);
        ret.put("alarmStreamVolume", alarmStreamVol);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBatteryExemption(PluginCall call) {
        try {
            Context ctx = getContext();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                if (pm != null && !pm.isIgnoringBatteryOptimizations(ctx.getPackageName())) {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                }
            }
            call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) {
            try {
                Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
            } catch (Exception ignored) {}
            call.resolve(new JSObject().put("ok", false));
        }
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            }
            call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) {
            call.resolve(new JSObject().put("ok", false));
        }
    }

    public static void rescheduleSavedAlarms(Context ctx) {
        try {
            scheduleFromPrefs(ctx);
        } catch (Exception ignored) {}
    }

    private static synchronized int scheduleFromPrefs(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return 0;

        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);

        // 1. 기존 예약 알람 취소
        try {
            JSONArray prevIds = new JSONArray(prefs.getString(KEY_PREV_IDS, "[]"));
            for (int i = 0; i < prevIds.length(); i++) {
                int id = prevIds.optInt(i, 0);
                if (id == 0) continue;
                Intent cancelIntent = new Intent(ctx, AlarmReceiver.class);
                cancelIntent.setAction(AlarmReceiver.ACTION_FIRE_ALARM);
                PendingIntent pi = PendingIntent.getBroadcast(
                        ctx,
                        id,
                        cancelIntent,
                        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                );
                if (pi != null) {
                    am.cancel(pi);
                    pi.cancel();
                }
            }
        } catch (Exception ignored) {}

        boolean enabled = prefs.getBoolean("enabled", true);
        if (!enabled) {
            prefs.edit().putString(KEY_PREV_IDS, "[]").apply();
            return 0;
        }

        long now = System.currentTimeMillis();
        List<Integer> scheduledIds = new ArrayList<>();
        try {
            JSONArray arr = new JSONArray(prefs.getString(KEY_ALARMS_JSON, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                long triggerAt = o.optLong("triggerAt", 0L);
                if (triggerAt <= now) continue;

                int id = o.optInt("id", (int) (triggerAt % Integer.MAX_VALUE));
                String key = o.optString("key", "");
                String title = o.optString("title", "[다이어리 알람]");
                String body = o.optString("body", "");
                boolean isDailyRoutine = o.optBoolean("isDailyRoutine", false);

                Intent intent = new Intent(ctx, AlarmReceiver.class);
                intent.setAction(AlarmReceiver.ACTION_FIRE_ALARM);
                intent.putExtra("alarmId", id);
                intent.putExtra("key", key);
                intent.putExtra("title", title);
                intent.putExtra("body", body);
                intent.putExtra("isDailyRoutine", isDailyRoutine);
                intent.putExtra("triggerAt", triggerAt);

                PendingIntent pi = PendingIntent.getBroadcast(
                        ctx,
                        id,
                        intent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );

                scheduleSingleAlarm(ctx, am, triggerAt, id, pi);
                scheduledIds.add(id);
            }
        } catch (Exception ignored) {}

        JSONArray nextIds = new JSONArray();
        for (Integer id : scheduledIds) nextIds.put(id);
        prefs.edit().putString(KEY_PREV_IDS, nextIds.toString()).apply();
        return scheduledIds.size();
    }

    private static void scheduleSingleAlarm(Context ctx, AlarmManager am, long triggerAt, int reqCode, PendingIntent pi) {
        Intent showIntent = new Intent(ctx, MainActivity.class);
        showIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent showPi = PendingIntent.getActivity(
                ctx,
                reqCode + 50000,
                showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        try {
            // setAlarmClock은 Doze 모드 및 삼성 화면 꺼짐 절전을 무시하고 최우선 정시 알람으로 동작함
            AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(triggerAt, showPi);
            am.setAlarmClock(info, pi);
        } catch (SecurityException se) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                }
            } catch (SecurityException se2) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                }
            }
        }
    }

    private static void emitApkProgress(String status, int percent, long loaded, long total, String message) {
        DiaryAlarmPlugin inst = activeInstance;
        if (inst == null) return;
        JSObject data = new JSObject();
        data.put("status", status);
        data.put("percent", percent);
        data.put("loaded", loaded);
        data.put("total", total);
        data.put("message", message != null ? message : "");
        inst.notifyListeners("apkDownloadProgress", data);
    }

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        if (downloadInProgress) {
            call.reject("Already downloading");
            return;
        }
        final String rawUrl = call.getString("url", "https://github.com/agell7982-boop/diary/raw/main/diary-debug.apk");
        final Context ctx = getContext().getApplicationContext();
        downloadInProgress = true;
        call.resolve(new JSObject().put("started", true));

        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                emitApkProgress("downloading", 0, 0, 0, "다운로드 준비 중...");
                String currentUrl = rawUrl;
                int redirects = 0;
                while (redirects < 10) {
                    URL u = new URL(currentUrl);
                    conn = (HttpURLConnection) u.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "DiaryApp-Updater/1.0");
                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM ||
                        code == HttpURLConnection.HTTP_MOVED_TEMP ||
                        code == HttpURLConnection.HTTP_SEE_OTHER ||
                        code == 307 || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || loc.isEmpty()) throw new Exception("Empty redirect location");
                        currentUrl = new URL(u, loc).toString();
                        redirects++;
                    } else {
                        break;
                    }
                }

                if (conn == null || conn.getResponseCode() < 200 || conn.getResponseCode() >= 300) {
                    int code = conn != null ? conn.getResponseCode() : -1;
                    throw new Exception("HTTP 오류 (" + code + ")");
                }

                long total = conn.getContentLengthLong();
                File updateDir = new File(ctx.getCacheDir(), "updates");
                if (!updateDir.exists()) updateDir.mkdirs();
                File tmpFile = new File(updateDir, "diary-update.apk.tmp");
                File apkFile = new File(updateDir, "diary-update.apk");
                if (tmpFile.exists()) tmpFile.delete();
                if (apkFile.exists()) apkFile.delete();

                long loaded = 0;
                int lastPct = -1;
                long lastEmitMs = 0;
                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(tmpFile)) {
                    byte[] buf = new byte[8192];
                    int len;
                    while ((len = in.read(buf)) != -1) {
                        out.write(buf, 0, len);
                        loaded += len;
                        int pct = total > 0 ? (int) Math.min(100, (loaded * 100L) / total) : -1;
                        long nowMs = System.currentTimeMillis();
                        if (pct != lastPct && (nowMs - lastEmitMs > 180 || pct == 100)) {
                            lastPct = pct;
                            lastEmitMs = nowMs;
                            emitApkProgress("downloading", Math.max(0, pct), loaded, total, "");
                        }
                    }
                    out.flush();
                }

                if (!tmpFile.renameTo(apkFile) || apkFile.length() < 500000L) {
                    throw new Exception("다운로드된 APK 파일이 올바르지 않습니다.");
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
                    pendingInstallApkPath = apkFile.getAbsolutePath();
                    emitApkProgress("need_permission", 100, loaded, total > 0 ? total : loaded, "앱 설치 권한 허용이 필요합니다.");
                } else {
                    emitApkProgress("installing", 100, loaded, total > 0 ? total : loaded, "설치 화면을 여는 중...");
                    launchApkInstaller(ctx, apkFile);
                }
            } catch (Exception e) {
                emitApkProgress("error", 0, 0, 0, e.getMessage() != null ? e.getMessage() : "다운로드 실패");
            } finally {
                if (conn != null) conn.disconnect();
                downloadInProgress = false;
            }
        }).start();
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            }
            call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) {
            call.resolve(new JSObject().put("ok", false));
        }
    }

    public static void resumePendingInstall(Context ctx) {
        if (pendingInstallApkPath == null) return;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || ctx.getPackageManager().canRequestPackageInstalls()) {
            String path = pendingInstallApkPath;
            pendingInstallApkPath = null;
            File f = new File(path);
            if (f.exists() && f.length() >= 500000L) {
                emitApkProgress("installing", 100, f.length(), f.length(), "설치 화면을 여는 중...");
                launchApkInstaller(ctx, f);
            }
        }
    }

    private static void launchApkInstaller(Context ctx, File apkFile) {
        try {
            Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", apkFile);
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(uri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            ctx.startActivity(install);
        } catch (Exception e) {
            emitApkProgress("error", 0, 0, 0, "설치 창 실행 실패: " + e.getMessage());
        }
    }

    @PluginMethod
    public void updateWidget(PluginCall call) {
        try {
            String date = call.getString("date", "");
            JSArray items = call.getArray("items");
            JSArray lockItems = call.getArray("lockItems");
            Boolean lockEnabledObj = call.getBoolean("lockScreenEnabled", false);
            boolean lockScreenEnabled = lockEnabledObj != null && lockEnabledObj;
            Boolean lockHideDoneObj = call.getBoolean("lockScreenHideDone", true);
            boolean lockScreenHideDone = lockHideDoneObj == null || lockHideDoneObj;
            String lockScreenColor = call.getString("lockScreenColor", "#46688F");
            String lockScreenShape = call.getString("lockScreenShape", "circle");
            String lockScreenContent = call.getString("lockScreenContent", "title_detail");
            String bgColor = call.getString("bgColor", "#FAF8F4");
            String txColor = call.getString("txColor", "#2B2A27");
            String dday = call.getString("dday", "");

            Context ctx = getContext();
            SharedPreferences prefs = ctx.getSharedPreferences(DiaryWidgetProvider.WIDGET_PREFS, Context.MODE_PRIVATE);
            prefs.edit()
                    .putString("date", date != null ? date : "")
                    .putString("items", items != null ? items.toString() : "[]")
                    .putString("lockItems", lockItems != null ? lockItems.toString() : "[]")
                    .putBoolean("lockScreenEnabled", lockScreenEnabled)
                    .putBoolean("lockScreenHideDone", lockScreenHideDone)
                    .putString("lockScreenColor", lockScreenColor != null ? lockScreenColor : "#46688F")
                    .putString("lockScreenShape", lockScreenShape != null ? lockScreenShape : "circle")
                    .putString("lockScreenContent", lockScreenContent != null ? lockScreenContent : "title_detail")
                    .putString("bgColor", bgColor != null ? bgColor : "#FAF8F4")
                    .putString("txColor", txColor != null ? txColor : "#2B2A27")
                    .putString("dday", dday != null ? dday : "")
                    .apply();

            DiaryWidgetProvider.updateAllWidgets(ctx);
            call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) {
            call.resolve(new JSObject().put("ok", false));
        }
    }
}
