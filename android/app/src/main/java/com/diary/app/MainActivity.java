package com.diary.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.DownloadListener;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DiaryAlarmPlugin.class);
        super.onCreate(savedInstanceState);

        try {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                webView.setDownloadListener(new DownloadListener() {
                    @Override
                    public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) {
                        try {
                            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(intent);
                        } catch (Exception e) {
                            e.printStackTrace();
                        }
                    }
                });
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        handleAlarmLaunchIntent(getIntent());
    }

    @Override
    public void onResume() {
        DiaryAlarmPlugin.setAppForeground(true);
        super.onResume();
        DiaryAlarmPlugin.resumePendingInstall(this);
    }

    @Override
    public void onPause() {
        DiaryAlarmPlugin.setAppForeground(false);
        super.onPause();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAlarmLaunchIntent(intent);
    }

    private void handleAlarmLaunchIntent(Intent intent) {
        if (intent == null || !intent.getBooleanExtra("fromAlarmNotification", false)) return;
        intent.removeExtra("fromAlarmNotification");

        try {
            Intent stopIntent = new Intent(this, AlarmRingService.class);
            stopIntent.setAction(AlarmRingService.ACTION_STOP);
            startService(stopIntent);
        } catch (Exception ignored) {}

        String key = intent.getStringExtra("alarmKey");
        String title = intent.getStringExtra("alarmTitle");
        String body = intent.getStringExtra("alarmBody");
        boolean isDailyRoutine = intent.getBooleanExtra("isDailyRoutine", false);
        DiaryAlarmPlugin.notifyNotificationTapped(key, title, body, isDailyRoutine);
    }
}
