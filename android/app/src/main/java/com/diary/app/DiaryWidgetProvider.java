package com.diary.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class DiaryWidgetProvider extends AppWidgetProvider {
    public static final String WIDGET_PREFS = "diary_widget_prefs";
    public static final String LOCKSCREEN_CHANNEL_ID = "diary_lockscreen_card_v2";
    public static final int LOCKSCREEN_NOTI_ID = 77002;

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAllWidgets(Context context) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(context);
            ComponentName cn = new ComponentName(context, DiaryWidgetProvider.class);
            int[] ids = mgr.getAppWidgetIds(cn);
            if (ids != null && ids.length > 0) {
                for (int id : ids) {
                    updateSingleWidget(context, mgr, id);
                }
            }
        } catch (Exception ignored) {}
        updateLockScreenNotification(context);
    }

    private static Bitmap createWidgetBgBitmap(int bgColor, int txColor, String shape, int alphaPct) {
        int w = 240, h = 140;
        Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);

        int clampedAlpha = Math.max(0, Math.min(100, alphaPct));
        int a = Math.round(255f * clampedAlpha / 100f);
        if (a <= 0) {
            return bmp;
        }

        float radius = 0f;
        if ("soft".equals(shape)) radius = 12f;
        else if ("round".equals(shape)) radius = 28f;

        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(Color.argb(a, Color.red(bgColor), Color.green(bgColor), Color.blue(bgColor)));
        paint.setStyle(Paint.Style.FILL);
        RectF rect = new RectF(1, 1, w - 1, h - 1);
        if (radius > 0f) {
            canvas.drawRoundRect(rect, radius, radius, paint);
        } else {
            canvas.drawRect(rect, paint);
        }

        Paint border = new Paint(Paint.ANTI_ALIAS_FLAG);
        border.setColor(Color.argb(Math.min(38, a), Color.red(txColor), Color.green(txColor), Color.blue(txColor)));
        border.setStyle(Paint.Style.STROKE);
        border.setStrokeWidth(2f);
        if (radius > 0f) {
            canvas.drawRoundRect(rect, radius, radius, border);
        } else {
            canvas.drawRect(rect, border);
        }
        return bmp;
    }

    private static List<String> buildTodayLines(SharedPreferences prefs) {
        String todayStr = new SimpleDateFormat("yyyy-MM-dd", Locale.KOREA).format(new Date());
        String savedDate = prefs.getString("date", "");
        String itemsJson = prefs.getString("items", "[]");
        List<String> lines = new ArrayList<>();
        if (todayStr.equals(savedDate)) {
            try {
                JSONArray arr = new JSONArray(itemsJson);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.optJSONObject(i);
                    if (o == null) continue;
                    String time = o.optString("time", "종일");
                    String title = o.optString("title", "");
                    boolean done = o.optBoolean("done", false);
                    StringBuilder line = new StringBuilder();
                    line.append(done ? "✓ " : "• ");
                    if (!time.isEmpty()) line.append(time).append(" ");
                    line.append(title);
                    lines.add(line.toString());
                }
            } catch (Exception ignored) {}
        }
        return lines;
    }

    private static void updateSingleWidget(Context context, AppWidgetManager mgr, int widgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_diary);
        SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);

        String bgHex = prefs.getString("bgColor", "#FAF8F4");
        String txHex = prefs.getString("txColor", "#2B2A27");
        String shape = prefs.getString("shape", "square");
        int alphaPct = prefs.getInt("alpha", 100);

        int bgColor = Color.parseColor("#FAF8F4");
        int txColor = Color.parseColor("#2B2A27");
        try { bgColor = Color.parseColor(bgHex); } catch (Exception ignored) {}
        try { txColor = Color.parseColor(txHex); } catch (Exception ignored) {}

        try {
            views.setImageViewBitmap(R.id.widget_bg, createWidgetBgBitmap(bgColor, txColor, shape, alphaPct));
        } catch (Exception ignored) {}
        views.setTextColor(R.id.widget_date, txColor);
        views.setTextColor(R.id.widget_body, txColor);
        int subColor = Color.argb(185, Color.red(txColor), Color.green(txColor), Color.blue(txColor));
        views.setTextColor(R.id.widget_count, subColor);

        String headerStr = new SimpleDateFormat("M월 d일 EEEE", Locale.KOREA).format(new Date());
        views.setTextViewText(R.id.widget_date, headerStr);

        String ddayStr = prefs.getString("dday", "");
        if (ddayStr != null && !ddayStr.isEmpty()) {
            views.setTextViewText(R.id.widget_dday, ddayStr);
            views.setViewVisibility(R.id.widget_dday, View.VISIBLE);
        } else {
            views.setViewVisibility(R.id.widget_dday, View.GONE);
        }

        List<String> lines = buildTodayLines(prefs);
        int count = lines.size();
        if (count == 0) {
            views.setTextViewText(R.id.widget_count, "");
            views.setTextViewText(R.id.widget_body, "오늘 등록된 일정이 없어요 🌿");
        } else {
            StringBuilder sb = new StringBuilder();
            int max = Math.min(5, count);
            for (int i = 0; i < max; i++) {
                if (sb.length() > 0) sb.append("\n");
                sb.append(lines.get(i));
            }
            if (count > max) {
                sb.append("\n외 ").append(count - max).append("건 더 있어요");
            }
            views.setTextViewText(R.id.widget_count, count + "건");
            views.setTextViewText(R.id.widget_body, sb.toString());
        }

        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
                context,
                widgetId + 60000,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, pi);

        mgr.updateAppWidget(widgetId, views);
    }

    public static void updateLockScreenNotification(Context context) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);
            boolean enabled = prefs.getBoolean("lockScreenEnabled", false);
            if (!enabled) {
                nm.cancel(LOCKSCREEN_NOTI_ID);
                return;
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                try { nm.deleteNotificationChannel("diary_lockscreen_card_v1"); } catch (Exception ignored) {}
                NotificationChannel ch = new NotificationChannel(
                        LOCKSCREEN_CHANNEL_ID,
                        "잠금화면 오늘 일정 위젯",
                        NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("잠금화면과 상단 알림창에 오늘 일정과 디데이를 펼쳐진 위젯 모양으로 무음 표시합니다.");
                ch.setSound(null, null);
                ch.enableVibration(false);
                ch.setShowBadge(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }

            String bgHex = prefs.getString("bgColor", "#FAF8F4");
            String txHex = prefs.getString("txColor", "#2B2A27");
            String shape = prefs.getString("shape", "square");
            int alphaPct = prefs.getInt("alpha", 100);
            int bgColor = Color.parseColor("#FAF8F4");
            int txColor = Color.parseColor("#2B2A27");
            try { bgColor = Color.parseColor(bgHex); } catch (Exception ignored) {}
            try { txColor = Color.parseColor(txHex); } catch (Exception ignored) {}

            String headerStr = new SimpleDateFormat("M월 d일 EEEE", Locale.KOREA).format(new Date());
            String ddayStr = prefs.getString("dday", "");
            List<String> lines = buildTodayLines(prefs);

            String title = headerStr + (lines.isEmpty() ? "" : " · 일정 " + lines.size() + "건");
            if (ddayStr != null && !ddayStr.isEmpty()) {
                title += " (" + ddayStr + ")";
            }

            StringBuilder compactBody = new StringBuilder();
            StringBuilder bigBody = new StringBuilder();
            if (lines.isEmpty()) {
                compactBody.append("오늘 등록된 일정이 없어요 🌿");
                bigBody.append("오늘 등록된 일정이 없어요 🌿");
            } else {
                int cMax = Math.min(3, lines.size());
                for (int i = 0; i < cMax; i++) {
                    if (compactBody.length() > 0) compactBody.append("\n");
                    compactBody.append(lines.get(i));
                }
                int bMax = Math.min(6, lines.size());
                for (int i = 0; i < bMax; i++) {
                    if (bigBody.length() > 0) bigBody.append("\n");
                    bigBody.append(lines.get(i));
                }
                if (lines.size() > bMax) {
                    bigBody.append("\n외 ").append(lines.size() - bMax).append("건 더 있어요");
                }
            }

            Bitmap bgBmp = null;
            try { bgBmp = createWidgetBgBitmap(bgColor, txColor, shape, Math.max(alphaPct, 0)); } catch (Exception ignored) {}
            int subCol = Color.argb(185, Color.red(txColor), Color.green(txColor), Color.blue(txColor));

            RemoteViews rvCompact = new RemoteViews(context.getPackageName(), R.layout.lockscreen_diary_compact);
            RemoteViews rvBig = new RemoteViews(context.getPackageName(), R.layout.lockscreen_diary);
            RemoteViews[] rvs = new RemoteViews[]{rvCompact, rvBig};
            for (int idx = 0; idx < rvs.length; idx++) {
                RemoteViews rv = rvs[idx];
                if (bgBmp != null) rv.setImageViewBitmap(R.id.lock_bg, bgBmp);
                rv.setTextColor(R.id.lock_date, txColor);
                rv.setTextColor(R.id.lock_body, txColor);
                rv.setTextColor(R.id.lock_count, subCol);
                rv.setTextViewText(R.id.lock_date, headerStr);
                if (ddayStr != null && !ddayStr.isEmpty()) {
                    rv.setTextViewText(R.id.lock_dday, ddayStr);
                    rv.setViewVisibility(R.id.lock_dday, View.VISIBLE);
                } else {
                    rv.setViewVisibility(R.id.lock_dday, View.GONE);
                }
                rv.setTextViewText(R.id.lock_count, lines.isEmpty() ? "" : lines.size() + "건");
                rv.setTextViewText(R.id.lock_body, idx == 0 ? compactBody.toString() : bigBody.toString());
            }

            Intent intent = new Intent(context, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(
                    context,
                    LOCKSCREEN_NOTI_ID,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            int iconRes = context.getApplicationInfo().icon != 0
                    ? context.getApplicationInfo().icon
                    : android.R.drawable.ic_menu_today;

            Notification noti = new NotificationCompat.Builder(context, LOCKSCREEN_CHANNEL_ID)
                    .setSmallIcon(iconRes)
                    .setContentTitle(title)
                    .setContentText(bigBody.toString())
                    .setCustomContentView(rvCompact)
                    .setCustomBigContentView(rvBig)
                    .setOngoing(true)
                    .setOnlyAlertOnce(true)
                    .setSilent(true)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setCategory(NotificationCompat.CATEGORY_EVENT)
                    .setContentIntent(pi)
                    .build();

            nm.notify(LOCKSCREEN_NOTI_ID, noti);
        } catch (Exception ignored) {}
    }
}
