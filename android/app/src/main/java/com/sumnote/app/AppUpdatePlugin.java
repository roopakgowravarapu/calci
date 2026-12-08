package com.sumnote.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    @PluginMethod
    public void getInstalledVersion(PluginCall call) {
        try {
            Context context = getContext();
            PackageInfo pInfo = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            JSObject ret = new JSObject();
            ret.put("versionName", pInfo.versionName != null ? pInfo.versionName : "1.0");
            ret.put("versionCode", pInfo.getLongVersionCode());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to read installed version: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        String downloadUrl = call.getString("url");
        if (downloadUrl == null || downloadUrl.trim().isEmpty()) {
            call.reject("Download URL is required.");
            return;
        }

        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                Context context = getContext();
                File apkFile = new File(context.getCacheDir(), "SumNote-update.apk");
                if (apkFile.exists()) {
                    apkFile.delete();
                }

                // Follow redirects manually across http/https if needed (GitHub Releases redirects to S3)
                String currentUrl = downloadUrl;
                int redirectCount = 0;
                while (redirectCount < 5) {
                    URL url = new URL(currentUrl);
                    connection = (HttpURLConnection) url.openConnection();
                    connection.setInstanceFollowRedirects(true);
                    connection.setConnectTimeout(15000);
                    connection.setReadTimeout(30000);
                    connection.setRequestProperty("User-Agent", "SumNote-Android-Updater");
                    connection.connect();

                    int status = connection.getResponseCode();
                    if (status == HttpURLConnection.HTTP_MOVED_TEMP
                            || status == HttpURLConnection.HTTP_MOVED_PERM
                            || status == 307
                            || status == 308) {
                        String nextUrl = connection.getHeaderField("Location");
                        connection.disconnect();
                        if (nextUrl == null || nextUrl.isEmpty()) {
                            throw new Exception("Redirect location missing.");
                        }
                        currentUrl = nextUrl;
                        redirectCount++;
                        continue;
                    }
                    break;
                }

                if (connection == null) {
                    throw new Exception("Could not open connection.");
                }

                int responseCode = connection.getResponseCode();
                if (responseCode < 200 || responseCode >= 300) {
                    throw new Exception("Download failed with HTTP " + responseCode);
                }

                long totalBytes = connection.getContentLengthLong();
                long downloadedBytes = 0;
                int lastReportedPercent = -1;

                try (InputStream input = new BufferedInputStream(connection.getInputStream());
                     FileOutputStream output = new FileOutputStream(apkFile)) {
                    byte[] buffer = new byte[32768];
                    int bytesRead;
                    while ((bytesRead = input.read(buffer)) != -1) {
                        output.write(buffer, 0, bytesRead);
                        downloadedBytes += bytesRead;

                        if (totalBytes > 0) {
                            int percent = (int) ((downloadedBytes * 100L) / totalBytes);
                            if (percent != lastReportedPercent) {
                                lastReportedPercent = percent;
                                JSObject progress = new JSObject();
                                progress.put("progress", percent);
                                progress.put("downloadedBytes", downloadedBytes);
                                progress.put("totalBytes", totalBytes);
                                notifyListeners("updateProgress", progress);
                            }
                        }
                    }
                    output.flush();
                }

                if (!apkFile.exists() || apkFile.length() == 0) {
                    throw new Exception("Downloaded APK file is empty.");
                }

                Uri apkUri = FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    apkFile
                );

                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

                getActivity().runOnUiThread(() -> {
                    getActivity().startActivity(installIntent);
                    call.resolve();
                });
            } catch (Exception e) {
                call.reject("Update download failed: " + e.getMessage(), e);
            } finally {
                if (connection != null) {
                    connection.disconnect();
                }
            }
        }).start();
    }
}
