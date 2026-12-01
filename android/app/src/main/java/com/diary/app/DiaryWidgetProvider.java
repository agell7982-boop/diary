package com.diary.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class DiaryWidgetProvider extends AppWidgetProvider {
    public static final String WIDGET_PREFS = "diary_widget_prefs";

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
    }

    private static void updateSingleWidget(Context context, AppWidgetManager mgr, int widgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_diary);
        SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);

        String bgHex = prefs.getString("bgColor", "#FAF8F4");
        String txHex = prefs.getString("txColor", "#2B2A27");
        int bgColor = Color.parseColor("#FAF8F4");
        int txColor = Color.parseColor("#2B2A27");
        try { bgColor = Color.parseColor(bgHex); } catch (Exception ignored) {}
        try { txColor = Color.parseColor(txHex); } catch (Exception ignored) {}

        views.setInt(R.id.widget_bg, "setColorFilter", bgColor);
        views.setTextColor(R.id.widget_date, txColor);
        views.setTextColor(R.id.widget_body, txColor);
        int subColor = Color.argb(175, Color.red(txColor), Color.green(txColor), Color.blue(txColor));
        views.setTextColor(R.id.widget_count, subColor);

        String todayStr = new SimpleDateFormat("yyyy-MM-dd", Locale.KOREA).format(new Date());
        String headerStr = new SimpleDateFormat("M월 d일 EEEE", Locale.KOREA).format(new Date());
        views.setTextViewText(R.id.widget_date, headerStr);
        String ddayStr = prefs.getString("dday", "");
        views.setTextViewText(R.id.widget_dday, ddayStr);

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
}
