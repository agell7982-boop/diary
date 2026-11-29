package com.diary.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import androidx.core.app.NotificationCompat;

import java.io.File;

public class AlarmRingService extends Service {
    public static final String ACTION_START = "com.diary.app.ALARM_START";
    public static final String ACTION_STOP = "com.diary.app.ALARM_STOP";
    public static final String CHANNEL_ID = "diary_alarm_ring_v4";
    public static final String MISSED_CHANNEL_ID = "diary_alarm_missed_v4";
    public static final int RING_NOTI_ID = 77001;

    private MediaPlayer mediaPlayer;
    private Vibrator vibrator;
    private Handler timeoutHandler;
    private Runnable timeoutRunnable;
    private String lastTitle = "다이어리 알람";
    private String lastBody = "";
    private String lastKey = "";
    private boolean lastDaily = false;
    private int currentNotiId = RING_NOTI_ID;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || ACTION_STOP.equals(intent.getAction())) {
            stopEverything(true);
            return START_NOT_STICKY;
        }

        lastTitle = intent.getStringExtra("title");
        if (lastTitle == null || lastTitle.isEmpty()) lastTitle = "[다이어리 알람]";
        lastBody = intent.getStringExtra("body");
        if (lastBody == null) lastBody = "";
        lastKey = intent.getStringExtra("key");
        if (lastKey == null) lastKey = "";
        lastDaily = intent.getBooleanExtra("isDailyRoutine", false);
        int alarmId = intent.getIntExtra("alarmId", RING_NOTI_ID);
        currentNotiId = Math.abs(alarmId) + 100;

        ensureChannels();

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        openIntent.putExtra("fromAlarmNotification", true);
        openIntent.putExtra("alarmKey", lastKey);
        openIntent.putExtra("alarmTitle", lastTitle);
        openIntent.putExtra("alarmBody", lastBody);
        openIntent.putExtra("isDailyRoutine", lastDaily);

        PendingIntent openPi = PendingIntent.getActivity(
                this,
                currentNotiId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent stopIntent = new Intent(this, AlarmRingService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(
                this,
                currentNotiId + 1,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int iconRes = getApplicationInfo().icon != 0 ? getApplicationInfo().icon : android.R.drawable.ic_lock_idle_alarm;

        Notification noti = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(iconRes)
                .setContentTitle(lastTitle)
                .setContentText(lastBody.isEmpty() ? "터치하여 일정을 확인하세요" : lastBody)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(lastBody.isEmpty() ? "터치하여 일정을 확인하세요" : lastBody))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setContentIntent(openPi)
                .setDeleteIntent(stopPi)
                .addAction(0, "알람 끄기", stopPi)
                .setAutoCancel(true)
                .setSilent(true)
                .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(RING_NOTI_ID, noti, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(RING_NOTI_ID, noti, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(RING_NOTI_ID, noti);
        }

        startSoundAndVibration();

        return START_NOT_STICKY;
    }

    private void ensureChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel ringCh = new NotificationChannel(
                CHANNEL_ID,
                "다이어리 알람 (내 음악/벨소리)",
                NotificationManager.IMPORTANCE_HIGH
        );
        ringCh.setDescription("화면이 꺼져 있을 때도 선택한 음악이나 벨소리로 알람을 울립니다.");
        ringCh.setSound(null, null);
        ringCh.enableVibration(false);
        ringCh.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ringCh);

        NotificationChannel missedCh = new NotificationChannel(
                MISSED_CHANNEL_ID,
                "다이어리 놓친/완료된 알람",
                NotificationManager.IMPORTANCE_DEFAULT
        );
        missedCh.setSound(null, null);
        missedCh.enableVibration(false);
        missedCh.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(missedCh);
    }

    private void startSoundAndVibration() {
        releasePlayer();
        cancelTimeout();

        SharedPreferences prefs = getSharedPreferences(DiaryAlarmPlugin.PREFS_NAME, MODE_PRIVATE);
        String soundType = prefs.getString("soundType", "chime");
        int volume = prefs.getInt("volume", 80);
        float volFloat = Math.max(0f, Math.min(1f, volume / 100f));

        // 1. 진동
        if (volume > 0) {
            triggerVibration();
        }

        // 2. 음량이 0이면 소리 재생 생략 (알림만 표시)
        if (volFloat <= 0f) {
            scheduleTimeout(15000L, true);
            return;
        }

        boolean isCustom = "custom".equals(soundType);
        File customFile = new File(getFilesDir(), DiaryAlarmPlugin.CUSTOM_AUDIO_FILE);

        boolean started = false;
        if (isCustom && customFile.exists() && customFile.length() > 0) {
            started = playFile(customFile.getAbsolutePath(), volFloat, false);
            if (started) {
                scheduleTimeout(90000L, true);
            }
        }

        if (!started) {
            // 내장 사운드 (sound_chime, sound_beep, sound_bell, sound_marimba) 또는 기본 alarm_bell
            String resName = "sound_" + (soundType != null ? soundType : "chime");
            int resId = getResources().getIdentifier(resName, "raw", getPackageName());
            if (resId == 0) {
                resId = getResources().getIdentifier("sound_chime", "raw", getPackageName());
            }
            if (resId == 0) {
                resId = getResources().getIdentifier("alarm_bell", "raw", getPackageName());
            }
            if (resId != 0) {
                started = playRawResource(resId, volFloat, true);
                if (started) {
                    scheduleTimeout(20000L, true);
                }
            }
        }

        if (!started) {
            scheduleTimeout(8000L, true);
        }
    }

    private boolean playFile(String path, float vol, boolean loop) {
        try {
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setDataSource(path);
            mediaPlayer.setLooping(loop);
            mediaPlayer.setVolume(vol, vol);
            mediaPlayer.setOnCompletionListener(mp -> {
                if (!loop) {
                    postMissedNotification();
                    stopEverything(false);
                }
            });
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                releasePlayer();
                int fallbackId = getResources().getIdentifier("sound_chime", "raw", getPackageName());
                if (fallbackId != 0) {
                    playRawResource(fallbackId, vol, true);
                    scheduleTimeout(20000L, true);
                }
                return true;
            });
            mediaPlayer.prepare();
            mediaPlayer.start();
            return true;
        } catch (Exception e) {
            releasePlayer();
            return false;
        }
    }

    private boolean playRawResource(int resId, float vol, boolean loop) {
        try (AssetFileDescriptor afd = getResources().openRawResourceFd(resId)) {
            if (afd == null) return false;
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            mediaPlayer.setLooping(loop);
            mediaPlayer.setVolume(vol, vol);
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                releasePlayer();
                return true;
            });
            mediaPlayer.prepare();
            mediaPlayer.start();
            return true;
        } catch (Exception e) {
            releasePlayer();
            return false;
        }
    }

    private void triggerVibration() {
        try {
            long[] pattern = new long[]{0, 450, 250, 450, 250, 450};
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) {
                    vibrator = vm.getDefaultVibrator();
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
                }
            } else {
                vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (vibrator != null && vibrator.hasVibrator()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
                    } else {
                        vibrator.vibrate(pattern, -1);
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    private void scheduleTimeout(long delayMs, boolean keepSummaryNoti) {
        timeoutHandler = new Handler(Looper.getMainLooper());
        timeoutRunnable = () -> {
            if (keepSummaryNoti) {
                postMissedNotification();
            }
            stopEverything(false);
        };
        timeoutHandler.postDelayed(timeoutRunnable, delayMs);
    }

    private void postMissedNotification() {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            openIntent.putExtra("fromAlarmNotification", true);
            openIntent.putExtra("alarmKey", lastKey);
            openIntent.putExtra("alarmTitle", lastTitle);
            openIntent.putExtra("alarmBody", lastBody);
            openIntent.putExtra("isDailyRoutine", lastDaily);

            PendingIntent openPi = PendingIntent.getActivity(
                    this,
                    currentNotiId + 2,
                    openIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            int iconRes = getApplicationInfo().icon != 0 ? getApplicationInfo().icon : android.R.drawable.ic_lock_idle_alarm;
            Notification summary = new NotificationCompat.Builder(this, MISSED_CHANNEL_ID)
                    .setSmallIcon(iconRes)
                    .setContentTitle(lastTitle)
                    .setContentText(lastBody.isEmpty() ? "알람이 울렸습니다. 터치하여 확인하세요." : lastBody)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(lastBody))
                    .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                    .setContentIntent(openPi)
                    .setAutoCancel(true)
                    .setSilent(true)
                    .build();
            nm.notify(currentNotiId, summary);
        } catch (Exception ignored) {}
    }

    private void cancelTimeout() {
        if (timeoutHandler != null && timeoutRunnable != null) {
            timeoutHandler.removeCallbacks(timeoutRunnable);
        }
        timeoutHandler = null;
        timeoutRunnable = null;
    }

    private void releasePlayer() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
            } catch (Exception ignored) {}
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {}
            mediaPlayer = null;
        }
        if (vibrator != null) {
            try {
                vibrator.cancel();
            } catch (Exception ignored) {}
        }
    }

    private void stopEverything(boolean clearNotification) {
        cancelTimeout();
        releasePlayer();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        if (clearNotification) {
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    nm.cancel(RING_NOTI_ID);
                }
            } catch (Exception ignored) {}
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        cancelTimeout();
        releasePlayer();
        super.onDestroy();
    }
}
