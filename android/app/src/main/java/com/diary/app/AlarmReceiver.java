package com.diary.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;
import androidx.core.content.ContextCompat;

public class AlarmReceiver extends BroadcastReceiver {
    public static final String ACTION_FIRE_ALARM = "com.diary.app.FIRE_ALARM";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();

        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            DiaryAlarmPlugin.rescheduleSavedAlarms(context);
            DiaryWidgetProvider.updateAllWidgets(context);
            return;
        }

        if (!ACTION_FIRE_ALARM.equals(action)) return;

        String key = intent.getStringExtra("key");
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        boolean isDailyRoutine = intent.getBooleanExtra("isDailyRoutine", false);
        int alarmId = intent.getIntExtra("alarmId", AlarmRingService.RING_NOTI_ID);

        if (key != null && !key.isEmpty()) {
            DiaryAlarmPlugin.recordFiredKey(context, key, title, body, isDailyRoutine);
        }

        // 앱이 이미 포그라운드 화면으로 열려 있다면 JS의 모달/오디오가 즉시 처리하도록 전달
        if (DiaryAlarmPlugin.isAppForeground()) {
            DiaryAlarmPlugin.notifyForegroundAlarm(key, title, body, isDailyRoutine);
            return;
        }

        // 화면이 꺼져 있거나 백그라운드/종료 상태: WakeLock을 잡고 ForegroundService로 선택한 음악 즉시 재생
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "diary:AlarmWakeLock");
            wl.acquire(15000L);
        }

        Intent svcIntent = new Intent(context, AlarmRingService.class);
        svcIntent.setAction(AlarmRingService.ACTION_START);
        svcIntent.putExtra("key", key);
        svcIntent.putExtra("title", title);
        svcIntent.putExtra("body", body);
        svcIntent.putExtra("isDailyRoutine", isDailyRoutine);
        svcIntent.putExtra("alarmId", alarmId);

        ContextCompat.startForegroundService(context, svcIntent);
    }
}
