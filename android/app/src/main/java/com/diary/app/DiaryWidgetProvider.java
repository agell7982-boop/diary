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
import android.graphics.Path;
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
    public static final String LOCK_CHANNEL_ID = "diary_lockscreen_title_v2";
    public static final int LOCK_NOTI_ID = 77002;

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

    private static Bitmap createRoundedBgBitmap(int bgColor, int txColor, String shape, int accentColor) {
        int w = 240, h = 140;
        Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(bgColor);
        paint.setStyle(Paint.Style.FILL);
        float radius = "note".equals(shape) ? 10f : ("rounded".equals(shape) ? 20f : 32f);
        RectF rect = new RectF(1, 1, w - 1, h - 1);
        canvas.drawRoundRect(rect, radius, radius, paint);

        if ("note".equals(shape)) {
            Paint bar = new Paint(Paint.ANTI_ALIAS_FLAG);
            bar.setColor(accentColor);
            bar.setStyle(Paint.Style.FILL);
            canvas.drawRoundRect(new RectF(1, 1, w - 1, 10), 8f, 8f, bar);
        }

        Paint border = new Paint(Paint.ANTI_ALIAS_FLAG);
        border.setColor(Color.argb(42, Color.red(txColor), Color.green(txColor), Color.blue(txColor)));
        border.setStyle(Paint.Style.STROKE);
        border.setStrokeWidth(2f);
        canvas.drawRoundRect(rect, radius, radius, border);
        return bmp;
    }

    private static Bitmap createLockShapeBitmap(int accentColor, String shape) {
        int sz = 96;
        Bitmap bmp = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);
        Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG);
        bg.setColor(accentColor);
        bg.setStyle(Paint.Style.FILL);

        Paint fg = new Paint(Paint.ANTI_ALIAS_FLAG);
        fg.setColor(Color.WHITE);
        fg.setStyle(Paint.Style.FILL);

        Paint line = new Paint(Paint.ANTI_ALIAS_FLAG);
        line.setColor(accentColor);
        line.setStyle(Paint.Style.STROKE);
        line.setStrokeWidth(5f);
        line.setStrokeCap(Paint.Cap.ROUND);

        if ("rounded".equals(shape)) {
            canvas.drawRoundRect(new RectF(8, 8, sz - 8, sz - 8), 22f, 22f, bg);
            canvas.drawRoundRect(new RectF(24, 24, sz - 24, sz - 24), 10f, 10f, fg);
        } else if ("note".equals(shape)) {
            Path p = new Path();
            p.moveTo(14, 10);
            p.lineTo(sz - 14, 10);
            p.lineTo(sz - 14, sz - 28);
            p.lineTo(sz - 32, sz - 10);
            p.lineTo(14, sz - 10);
            p.close();
            canvas.drawPath(p, bg);

            Paint fold = new Paint(Paint.ANTI_ALIAS_FLAG);
            fold.setColor(Color.argb(95, 255, 255, 255));
            Path f = new Path();
            f.moveTo(sz - 32, sz - 28);
            f.lineTo(sz - 14, sz - 28);
            f.lineTo(sz - 32, sz - 10);
            f.close();
            canvas.drawPath(f, fold);

            Paint whiteLine = new Paint(Paint.ANTI_ALIAS_FLAG);
            whiteLine.setColor(Color.WHITE);
            whiteLine.setStrokeWidth(5.5f);
            whiteLine.setStrokeCap(Paint.Cap.ROUND);
            canvas.drawLine(26, 34, sz - 26, 34, whiteLine);
            canvas.drawLine(26, 50, sz - 28, 50, whiteLine);
            canvas.drawLine(26, 66, sz - 42, 66, whiteLine);
        } else {
            // circle default
            canvas.drawCircle(sz / 2f, sz / 2f, 40f, bg);
            Paint ring = new Paint(Paint.ANTI_ALIAS_FLAG);
            ring.setColor(Color.WHITE);
            ring.setStyle(Paint.Style.STROKE);
            ring.setStrokeWidth(6f);
            canvas.drawCircle(sz / 2f, sz / 2f, 20f, ring);
        }
        return bmp;
    }

    private static int safeColor(String hex, String fallback) {
        try {
            if (hex != null && !hex.isEmpty()) return Color.parseColor(hex);
        } catch (Exception ignored) {}
        return Color.parseColor(fallback);
    }

    private static void updateSingleWidget(Context context, AppWidgetManager mgr, int widgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_diary);
        SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);

        int bgColor = safeColor(prefs.getString("bgColor", "#FAF8F4"), "#FAF8F4");
        int txColor = safeColor(prefs.getString("txColor", "#2B2A27"), "#2B2A27");
        int accentColor = safeColor(prefs.getString("lockScreenColor", "#46688F"), "#46688F");
        String shape = prefs.getString("lockScreenShape", "circle");

        try {
            views.setImageViewBitmap(R.id.widget_bg, createRoundedBgBitmap(bgColor, txColor, shape, accentColor));
        } catch (Exception ignored) {}
        views.setTextColor(R.id.widget_date, txColor);
        views.setTextColor(R.id.widget_body, txColor);
        int subColor = Color.argb(175, Color.red(txColor), Color.green(txColor), Color.blue(txColor));
        views.setTextColor(R.id.widget_count, subColor);

        String todayStr = new SimpleDateFormat("yyyy-MM-dd", Locale.KOREA).format(new Date());
        String headerStr = new SimpleDateFormat("M월 d일 EEEE", Locale.KOREA).format(new Date());
        views.setTextViewText(R.id.widget_date, headerStr);

        String ddayStr = prefs.getString("dday", "");
        if (ddayStr != null && !ddayStr.isEmpty()) {
            views.setTextViewText(R.id.widget_dday, ddayStr);
            views.setViewVisibility(R.id.widget_dday, View.VISIBLE);
        } else {
            views.setViewVisibility(R.id.widget_dday, View.GONE);
        }

        String savedDate = prefs.getString("date", "");
        String itemsJson = prefs.getString("items", "[]");

        StringBuilder sb = new StringBuilder();
        int count = 0;
        if (todayStr.equals(savedDate)) {
            try {
                JSONArray arr = new JSONArray(itemsJson);
                count = arr.length();
                int max = Math.min(5, count);
                for (int i = 0; i < max; i++) {
                    JSONObject o = arr.optJSONObject(i);
                    if (o == null) continue;
                    String time = o.optString("time", "종일");
                    String title = o.optString("title", "");
                    boolean done = o.optBoolean("done", false);
                    if (sb.length() > 0) sb.append("\n");
                    sb.append(done ? "✓ " : "• ");
                    if (!time.isEmpty()) sb.append(time).append(" ");
                    sb.append(title);
                }
                if (count > max) {
                    sb.append("\n외 ").append(count - max).append("건 더 있어요");
                }
            } catch (Exception ignored) {}
        }

        if (count == 0) {
            views.setTextViewText(R.id.widget_count, "");
            views.setTextViewText(R.id.widget_body, "오늘 등록된 일정이 없어요 🌿");
        } else {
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

    private static String bulletFor(String kind, String shape, boolean done) {
        if (done) return "✓ ";
        if ("rounded".equals(shape)) {
            if ("thought".equals(kind)) return "🟥 ";
            if ("memo".equals(kind)) return "🟨 ";
            return "🟩 ";
        }
        if ("note".equals(shape)) {
            return "📝 ";
        }
        if ("thought".equals(kind)) return "🔴 ";
        if ("memo".equals(kind)) return "🟡 ";
        return "🟢 ";
    }

    public static void updateLockScreenNotification(Context context) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                try { nm.deleteNotificationChannel("diary_lockscreen_card_v1"); } catch (Exception ignored) {}
                try { nm.deleteNotificationChannel("diary_lockscreen_card_v2"); } catch (Exception ignored) {}
                try { nm.deleteNotificationChannel("diary_lockscreen_title_v1"); } catch (Exception ignored) {}
            }

            SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);
            boolean enabled = prefs.getBoolean("lockScreenEnabled", false);
            if (!enabled) {
                nm.cancel(LOCK_NOTI_ID);
                return;
            }

            String lockJson = prefs.getString("lockItems", "[]");
            String ddayStr = prefs.getString("dday", "");
            boolean hideDone = prefs.getBoolean("lockScreenHideDone", true);
            int accentColor = safeColor(prefs.getString("lockScreenColor", "#46688F"), "#46688F");
            String shape = prefs.getString("lockScreenShape", "circle");
            String contentMode = prefs.getString("lockScreenContent", "title_detail");

            List<String> lines = new ArrayList<>();
            String singleTitle = "";
            String singleDetail = "";
            try {
                JSONArray arr = new JSONArray(lockJson);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.optJSONObject(i);
                    if (o == null) continue;
                    String kind = o.optString("kind", "event");
                    String kindLabel = o.optString("kindLabel", "일정");
                    String time = o.optString("time", "");
                    String title = o.optString("title", "");
                    String detail = o.optString("detail", "");
                    boolean done = o.optBoolean("done", false);
                    if (hideDone && done) continue;
                    if (title.isEmpty()) continue;

                    String bullet = bulletFor(kind, shape, done);
                    StringBuilder line = new StringBuilder();
                    line.append(bullet);
                    if ("title_time".equals(contentMode) && !time.isEmpty() && !"종일".equals(time)) {
                        line.append(time).append(" ");
                    }
                    line.append("[").append(kindLabel).append("] ").append(title);
                    if ("title_detail".equals(contentMode) && !detail.isEmpty()) {
                        String oneLine = detail.replace("\r", "").replace("\n", " ").trim();
                        if (!oneLine.isEmpty()) {
                            if (oneLine.length() > 36) oneLine = oneLine.substring(0, 36) + "…";
                            line.append(" — ").append(oneLine);
                        }
                    }
                    lines.add(line.toString());
                    if (lines.size() == 1) {
                        singleTitle = bullet + "[" + kindLabel + "] " + title;
                        singleDetail = detail;
                    }
                }
            } catch (Exception ignored) {}

            if (lines.isEmpty()) {
                nm.cancel(LOCK_NOTI_ID);
                return;
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel ch = new NotificationChannel(
                        LOCK_CHANNEL_ID,
                        "잠금화면 메모·일정 표시",
                        NotificationManager.IMPORTANCE_DEFAULT
                );
                ch.setDescription("일정·생각·메모에서 잠금화면 표시를 선택한 글을 무음으로 보여줍니다.");
                ch.setSound(null, null);
                ch.enableVibration(false);
                ch.setShowBadge(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }

            String notiTitle;
            String notiSummary;
            NotificationCompat.Style style;
            if (lines.size() == 1) {
                notiTitle = singleTitle;
                if ("title_detail".equals(contentMode) && singleDetail != null && !singleDetail.trim().isEmpty()) {
                    notiSummary = singleDetail.trim();
                    style = new NotificationCompat.BigTextStyle()
                            .setBigContentTitle(singleTitle)
                            .bigText(singleDetail.trim())
                            .setSummaryText(ddayStr != null && !ddayStr.isEmpty() ? ddayStr : "나만의 다이어리");
                } else {
                    notiSummary = ddayStr != null && !ddayStr.isEmpty() ? ddayStr : "다이어리 잠금화면 메모";
                    style = null;
                }
            } else {
                notiTitle = lines.get(0) + " 외 " + (lines.size() - 1) + "건";
                notiSummary = lines.get(1);
                NotificationCompat.InboxStyle inbox = new NotificationCompat.InboxStyle();
                int max = Math.min(6, lines.size());
                for (int i = 0; i < max; i++) {
                    inbox.addLine(lines.get(i));
                }
                if (lines.size() > max) {
                    inbox.addLine("외 " + (lines.size() - max) + "건 더 있어요");
                }
                if (ddayStr != null && !ddayStr.isEmpty()) {
                    inbox.setSummaryText(ddayStr);
                }
                style = inbox;
            }

            Intent intent = new Intent(context, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(
                    context,
                    LOCK_NOTI_ID,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            int iconRes = context.getApplicationInfo().icon != 0
                    ? context.getApplicationInfo().icon
                    : android.R.drawable.ic_menu_today;

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, LOCK_CHANNEL_ID)
                    .setSmallIcon(iconRes)
                    .setLargeIcon(createLockShapeBitmap(accentColor, shape))
                    .setColor(accentColor)
                    .setContentTitle(notiTitle)
                    .setContentText(notiSummary)
                    .setOngoing(true)
                    .setOnlyAlertOnce(true)
                    .setSilent(true)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                    .setContentIntent(pi);

            if (style != null) {
                builder.setStyle(style);
            }

            nm.notify(LOCK_NOTI_ID, builder.build());
        } catch (Exception ignored) {}
    }
}
