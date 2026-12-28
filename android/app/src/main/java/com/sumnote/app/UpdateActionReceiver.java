package com.sumnote.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

public class UpdateActionReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null || intent.getAction() == null) {
            return;
        }

        String action = intent.getAction();
        String version = intent.getStringExtra(AppUpdatePlugin.EXTRA_VERSION);
        String title = intent.getStringExtra(AppUpdatePlugin.EXTRA_TITLE);
        String body = intent.getStringExtra(AppUpdatePlugin.EXTRA_BODY);
        String downloadUrl = intent.getStringExtra(AppUpdatePlugin.EXTRA_DOWNLOAD_URL);

        if (AppUpdatePlugin.ACTION_UPDATE_NOW.equals(action)) {
            AppUpdatePlugin.clearSnoozeAndCancelReminder(context);

            if (AppUpdatePlugin.isDownloadInProgress()) {
                return;
            }

            Intent serviceIntent = new Intent(context, UpdateDownloadService.class);
            serviceIntent.putExtra(AppUpdatePlugin.EXTRA_VERSION, version);
            serviceIntent.putExtra(AppUpdatePlugin.EXTRA_TITLE, title);
            serviceIntent.putExtra(AppUpdatePlugin.EXTRA_BODY, body);
            serviceIntent.putExtra(AppUpdatePlugin.EXTRA_DOWNLOAD_URL, downloadUrl);
            ContextCompat.startForegroundService(context, serviceIntent);
            return;
        }

        if (AppUpdatePlugin.ACTION_LATER.equals(action)) {
            NotificationManagerCompat.from(context).cancel(AppUpdatePlugin.UPDATE_NOTIFICATION_ID);
            long remindAtMs = System.currentTimeMillis() + AppUpdatePlugin.REMINDER_DELAY_MS;

            SharedPreferences prefs = context.getSharedPreferences(AppUpdatePlugin.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                .putString(AppUpdatePlugin.KEY_SNOOZED_VERSION, version != null ? version : "")
                .putLong(AppUpdatePlugin.KEY_REMIND_AT_MS, remindAtMs)
                .putString(AppUpdatePlugin.KEY_SNOOZED_TITLE, title != null ? title : "SumNote Update Available")
                .putString(AppUpdatePlugin.KEY_SNOOZED_BODY, body != null ? body : "")
                .putString(AppUpdatePlugin.KEY_SNOOZED_URL, downloadUrl != null ? downloadUrl : "")
                .apply();

            scheduleReminderAlarm(context, remindAtMs, version, title, body, downloadUrl);
            return;
        }

        if (AppUpdatePlugin.ACTION_REMIND_UPDATE.equals(action)) {
            final PendingResult pendingResult = goAsync();
            new Thread(() -> {
                try {
                    AppUpdatePlugin.reconcileSnoozeIfUpdated(context);

                    SharedPreferences prefs = context.getSharedPreferences(AppUpdatePlugin.PREFS_NAME, Context.MODE_PRIVATE);
                    String snoozedVersion = prefs.getString(AppUpdatePlugin.KEY_SNOOZED_VERSION, "");
                    if (snoozedVersion == null || snoozedVersion.isEmpty()) {
                        return;
                    }

                    String installedVersion = getInstalledVersionName(context);
                    if (AppUpdatePlugin.compareSemver(installedVersion, snoozedVersion) >= 0) {
                        AppUpdatePlugin.clearSnoozeAndCancelReminder(context);
                        return;
                    }

                    String[] verified = AppUpdatePlugin.revalidatePublishedReleaseSync("roopakgowravarapu/calci", snoozedVersion);
                    if (verified == null) {
                        AppUpdatePlugin.clearSnoozeAndCancelReminder(context);
                        NotificationManagerCompat.from(context).cancel(AppUpdatePlugin.UPDATE_NOTIFICATION_ID);
                        return;
                    }

                    String savedTitle = prefs.getString(AppUpdatePlugin.KEY_SNOOZED_TITLE, "SumNote v" + snoozedVersion + " Available");
                    String savedBody = prefs.getString(
                        AppUpdatePlugin.KEY_SNOOZED_BODY,
                        "Version v" + snoozedVersion + " is ready to install."
                    );

                    AppUpdatePlugin.clearSnoozeAndCancelReminder(context);
                    AppUpdatePlugin.postUpdateNotification(
                        context,
                        snoozedVersion,
                        savedTitle,
                        savedBody,
                        verified[0],
                        true
                    );
                } finally {
                    pendingResult.finish();
                }
            }).start();
        }
    }

    private static void scheduleReminderAlarm(
        Context context,
        long triggerAtMs,
        String version,
        String title,
        String body,
        String downloadUrl
    ) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            return;
        }

        PendingIntent reminderPi = AppUpdatePlugin.buildReminderPendingIntent(
            context,
            version,
            title,
            body,
            downloadUrl
        );

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, reminderPi);
        } else {
            alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMs, reminderPi);
        }
    }

    private static String getInstalledVersionName(Context context) {
        try {
            PackageInfo pInfo = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            return pInfo.versionName != null ? pInfo.versionName : "1.0";
        } catch (Exception e) {
            return "1.0";
        }
    }
}
