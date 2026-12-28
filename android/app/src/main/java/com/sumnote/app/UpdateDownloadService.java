package com.sumnote.app;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

public class UpdateDownloadService extends Service {

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        final String version = intent != null ? intent.getStringExtra(AppUpdatePlugin.EXTRA_VERSION) : "";
        final String title = intent != null ? intent.getStringExtra(AppUpdatePlugin.EXTRA_TITLE) : "";
        final String body = intent != null ? intent.getStringExtra(AppUpdatePlugin.EXTRA_BODY) : "";
        final String rawUrl = intent != null ? intent.getStringExtra(AppUpdatePlugin.EXTRA_DOWNLOAD_URL) : "";
        final String rawSha256 = intent != null ? intent.getStringExtra(AppUpdatePlugin.EXTRA_SHA256) : "";

        AppUpdatePlugin.ensureUpdateChannel(this);
        Notification initialNotification = buildProgressNotification(version, 0, true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                AppUpdatePlugin.UPDATE_NOTIFICATION_ID,
                initialNotification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            );
        } else {
            startForeground(AppUpdatePlugin.UPDATE_NOTIFICATION_ID, initialNotification);
        }

        new Thread(() -> {
            try {
                String downloadUrl = (rawUrl != null && !rawUrl.trim().isEmpty())
                    ? rawUrl.trim()
                    : "";
                String expectedSha256 = (rawSha256 != null) ? rawSha256.trim() : "";

                if (version != null && !version.trim().isEmpty()) {
                    String[] verified = AppUpdatePlugin.revalidatePublishedReleaseSync("roopakgowravarapu/calci", version);
                    if (verified == null) {
                        AppUpdatePlugin.clearSnoozeAndCancelReminder(getApplicationContext());
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                            stopForeground(STOP_FOREGROUND_REMOVE);
                        } else {
                            stopForeground(true);
                        }
                        NotificationManagerCompat.from(getApplicationContext())
                            .cancel(AppUpdatePlugin.UPDATE_NOTIFICATION_ID);
                        stopSelf(startId);
                        return;
                    }
                    downloadUrl = verified[0];
                    if (!verified[1].isEmpty()) {
                        expectedSha256 = verified[1];
                    }
                } else if (downloadUrl.isEmpty()) {
                    downloadUrl = AppUpdatePlugin.resolveLatestApkDownloadUrlSync("roopakgowravarapu/calci");
                }

                if (downloadUrl == null || downloadUrl.isEmpty()) {
                    throw new Exception("Update download URL not found.");
                }

                final long[] lastUpdateMs = { 0L };
                final int[] lastPercent = { -1 };

                Intent installIntent = AppUpdatePlugin.downloadApkAndBuildInstallIntent(
                    getApplicationContext(),
                    downloadUrl,
                    expectedSha256,
                    (percent, downloadedBytes, totalBytes) -> {
                        long now = System.currentTimeMillis();
                        if (percent != lastPercent[0] && (percent == 100 || percent - lastPercent[0] >= 5 || now - lastUpdateMs[0] >= 350)) {
                            lastPercent[0] = percent;
                            lastUpdateMs[0] = now;
                            Notification progressNotif = buildProgressNotification(version, percent, false);
                            NotificationManagerCompat.from(getApplicationContext())
                                .notify(AppUpdatePlugin.UPDATE_NOTIFICATION_ID, progressNotif);
                        }
                    }
                );

                // Detach foreground so the ready-to-install notification remains tappable
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    stopForeground(STOP_FOREGROUND_DETACH);
                } else {
                    stopForeground(false);
                }

                Notification readyNotif = buildReadyToInstallNotification(version, installIntent);
                NotificationManagerCompat.from(getApplicationContext())
                    .notify(AppUpdatePlugin.UPDATE_NOTIFICATION_ID, readyNotif);

                try {
                    getApplicationContext().startActivity(installIntent);
                } catch (Exception ignored) {
                    // On locked screens or strict OEMs (iQOO/Vivo), tapping the ready notification opens the installer
                }
            } catch (IllegalStateException alreadyRunning) {
                // Ignore duplicate tap while another download is active
            } catch (Exception e) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    stopForeground(STOP_FOREGROUND_DETACH);
                } else {
                    stopForeground(false);
                }

                Notification failedNotif = buildFailedNotification(version, title, body, rawUrl, e.getMessage());
                NotificationManagerCompat.from(getApplicationContext())
                    .notify(AppUpdatePlugin.UPDATE_NOTIFICATION_ID, failedNotif);
            } finally {
                stopSelf(startId);
            }
        }).start();

        return START_NOT_STICKY;
    }

    private Notification buildProgressNotification(String version, int percent, boolean indeterminate) {
        String label = (version != null && !version.isEmpty())
            ? "Downloading SumNote v" + version
            : "Downloading SumNote Update";
        String subText = indeterminate ? "Connecting..." : percent + "% downloaded";

        return new NotificationCompat.Builder(this, AppUpdatePlugin.UPDATE_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(0x087F8C)
            .setContentTitle(label)
            .setContentText(subText)
            .setProgress(100, Math.max(0, Math.min(100, percent)), indeterminate)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build();
    }

    private Notification buildReadyToInstallNotification(String version, Intent installIntent) {
        int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            pendingFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent installPi = PendingIntent.getActivity(
            this,
            AppUpdatePlugin.REQUEST_CODE_INSTALL,
            installIntent,
            pendingFlags
        );

        String label = (version != null && !version.isEmpty())
            ? "SumNote v" + version + " Ready to Install"
            : "SumNote Update Ready to Install";

        return new NotificationCompat.Builder(this, AppUpdatePlugin.UPDATE_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(0x087F8C)
            .setContentTitle(label)
            .setContentText("Tap to install the downloaded update.")
            .setProgress(0, 0, false)
            .setOngoing(false)
            .setAutoCancel(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(installPi)
            .build();
    }

    private Notification buildFailedNotification(
        String version,
        String title,
        String body,
        String downloadUrl,
        String errorMessage
    ) {
        PendingIntent retryPi = AppUpdatePlugin.buildUpdateActionPendingIntent(
            this,
            version,
            title,
            body,
            downloadUrl
        );
        PendingIntent laterPi = AppUpdatePlugin.buildLaterActionPendingIntent(
            this,
            version,
            title,
            body,
            downloadUrl
        );

        String text = (errorMessage != null && !errorMessage.isEmpty())
            ? "Could not download update (" + errorMessage + ")."
            : "Could not download update. Check your connection and try again.";

        return new NotificationCompat.Builder(this, AppUpdatePlugin.UPDATE_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(0x087F8C)
            .setContentTitle("SumNote Update Failed")
            .setContentText(text)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
            .setProgress(0, 0, false)
            .setOngoing(false)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .addAction(0, "Update Now", retryPi)
            .addAction(0, "Later", laterPi)
            .build();
    }
}
