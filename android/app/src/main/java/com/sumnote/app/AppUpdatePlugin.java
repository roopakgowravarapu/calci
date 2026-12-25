package com.sumnote.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "AppUpdate",
    permissions = {
        @Permission(
            strings = { Manifest.permission.POST_NOTIFICATIONS },
            alias = "notifications"
        )
    }
)
public class AppUpdatePlugin extends Plugin {

    private static final String UPDATE_CHANNEL_ID = "sumnote_updates_v2";
    private static final int UPDATE_NOTIFICATION_ID = 1001;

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
    public void consumePendingUpdateIntent(PluginCall call) {
        boolean openUpdate = false;
        try {
            if (getActivity() != null && getActivity().getIntent() != null) {
                Intent intent = getActivity().getIntent();
                openUpdate = intent.getBooleanExtra("open_update", false);
                if (openUpdate) {
                    intent.removeExtra("open_update");
                }
            }
        } catch (Exception ignored) {
        }
        JSObject ret = new JSObject();
        ret.put("openUpdate", openUpdate);
        call.resolve(ret);
    }

    @PluginMethod
    public void fetchReleaseCatalog(PluginCall call) {
        String repo = call.getString("repo", "roopakgowravarapu/calci");
        new Thread(() -> {
            try {
                String jsonBody = null;
                try {
                    // Resolve latest commit SHA via Atom feed to avoid GitHub API limits and CDN cache
                    String atom = readUrlString("https://github.com/" + repo + "/commits/main.atom?t=" + System.currentTimeMillis());
                    String sha = extractCommitShaFromAtom(atom);
                    String jsonUrl = sha != null
                        ? "https://raw.githubusercontent.com/" + repo + "/" + sha + "/releases.json"
                        : "https://raw.githubusercontent.com/" + repo + "/main/releases.json?t=" + System.currentTimeMillis();
                    jsonBody = readUrlString(jsonUrl);
                } catch (Exception primaryErr) {
                    jsonBody = readUrlString("https://raw.githubusercontent.com/" + repo + "/main/releases.json?t=" + System.currentTimeMillis());
                }

                JSObject ret = new JSObject(jsonBody);

                // Resolve live APK size for the newest published release when missing in releases.json
                try {
                    JSONArray releases = ret.optJSONArray("releases");
                    if (releases != null) {
                        for (int i = 0; i < releases.length(); i++) {
                            JSONObject entry = releases.optJSONObject(i);
                            if (entry != null && "published".equalsIgnoreCase(entry.optString("status", ""))) {
                                long existingSize = entry.optLong("assetSizeBytes", 0);
                                String dlUrl = entry.optString("downloadUrl", "");
                                if (existingSize <= 0 && !dlUrl.isEmpty()) {
                                    long resolvedSize = resolveUrlSize(dlUrl);
                                    if (resolvedSize > 0) {
                                        ret.put("resolvedAssetSizeBytes", resolvedSize);
                                        entry.put("assetSizeBytes", resolvedSize);
                                    }
                                }
                                break;
                            }
                        }
                    }
                } catch (Exception ignored) {
                }

                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Failed to fetch release catalog: " + e.getMessage(), e);
            }
        }).start();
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

    @PluginMethod
    public void checkNotificationPermission(PluginCall call) {
        boolean granted = true;
        if (Build.VERSION.SDK_INT >= 33) {
            granted = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (getPermissionState("notifications") != PermissionState.GRANTED) {
                requestPermissionForAlias("notifications", call, "notificationsPermissionCallback");
                return;
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", true);
        call.resolve(ret);
    }

    @PermissionCallback
    private void notificationsPermissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("notifications") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void showUpdateNotification(PluginCall call) {
        String version = call.getString("version", "");
        String title = call.getString("title", "SumNote Update Available");
        String body = call.getString(
            "body",
            version != null && !version.isEmpty()
                ? "Version v" + version + " is ready. Tap to open SumNote and update."
                : "A new version of SumNote is available. Tap to update."
        );

        try {
            Context context = getContext();

            if (Build.VERSION.SDK_INT >= 33) {
                if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
                    JSObject ret = new JSObject();
                    ret.put("shown", false);
                    call.resolve(ret);
                    return;
                }
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationManager manager = context.getSystemService(NotificationManager.class);
                if (manager != null) {
                    NotificationChannel channel = new NotificationChannel(
                        UPDATE_CHANNEL_ID,
                        "App Updates",
                        NotificationManager.IMPORTANCE_HIGH
                    );
                    channel.setDescription("Notifications when a new version of SumNote is available");
                    manager.createNotificationChannel(channel);
                }
            }

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            openIntent.putExtra("open_update", true);

            int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                pendingFlags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                UPDATE_NOTIFICATION_ID,
                openIntent,
                pendingFlags
            );

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, UPDATE_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification)
                .setColor(0x087F8C)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent);

            NotificationManagerCompat.from(context).notify(UPDATE_NOTIFICATION_ID, builder.build());

            JSObject ret = new JSObject();
            ret.put("shown", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to show update notification: " + e.getMessage(), e);
        }
    }

    static String extractCommitShaFromAtom(String atomXml) {
        if (atomXml == null) return null;
        Matcher m = Pattern.compile("Commit/([0-9a-f]{40})").matcher(atomXml);
        return m.find() ? m.group(1) : null;
    }

    static String decodeBasicHtmlEntities(String text) {
        if (text == null) return "";
        return text
            .replace("&amp;", "&")
            .replace("&#39;", "'")
            .replace("&apos;", "'")
            .replace("&quot;", "\"")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&nbsp;", " ");
    }

    static String extractReleaseNotesFromHtml(String html) {
        if (html == null || html.isEmpty()) return "";

        Matcher containerMatcher = Pattern.compile(
            "<div[^>]*data-test-selector=\"body-content\"[^>]*>([\\s\\S]*?)</div>",
            Pattern.CASE_INSENSITIVE
        ).matcher(html);
        if (!containerMatcher.find()) {
            containerMatcher = Pattern.compile(
                "<div[^>]*class=\"[^\"]*markdown-body[^\"]*\"[^>]*>([\\s\\S]*?)</div>",
                Pattern.CASE_INSENSITIVE
            ).matcher(html);
            if (!containerMatcher.find()) {
                return "";
            }
        }

        String block = containerMatcher.group(1);
        List<String> lines = new ArrayList<>();

        Matcher liMatcher = Pattern.compile("<li[^>]*>([\\s\\S]*?)</li>", Pattern.CASE_INSENSITIVE).matcher(block);
        while (liMatcher.find()) {
            String cleaned = decodeBasicHtmlEntities(liMatcher.group(1).replaceAll("<[^>]+>", " "))
                .replaceAll("\\s+", " ")
                .trim();
            if (!cleaned.isEmpty()) {
                lines.add(cleaned);
            }
        }

        if (lines.isEmpty()) {
            Matcher pMatcher = Pattern.compile("<p[^>]*>([\\s\\S]*?)</p>", Pattern.CASE_INSENSITIVE).matcher(block);
            while (pMatcher.find()) {
                String cleaned = decodeBasicHtmlEntities(pMatcher.group(1).replaceAll("<[^>]+>", " "))
                    .replaceAll("\\s+", " ")
                    .trim();
                if (!cleaned.isEmpty() && !cleaned.toLowerCase().startsWith("what's new in")) {
                    lines.add(cleaned);
                }
            }
        }

        return String.join("\n", lines);
    }

    private static long resolveUrlSize(String startUrl) {
        if (startUrl == null || startUrl.trim().isEmpty()) return 0;
        String currentUrl = startUrl;
        for (int i = 0; i < 6; i++) {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(currentUrl);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("HEAD");
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(6000);
                conn.setRequestProperty("User-Agent", "SumNote-Android-Updater");
                int status = conn.getResponseCode();
                if (status == HttpURLConnection.HTTP_MOVED_TEMP
                        || status == HttpURLConnection.HTTP_MOVED_PERM
                        || status == 307
                        || status == 308) {
                    String nextLoc = conn.getHeaderField("Location");
                    if (nextLoc == null || nextLoc.isEmpty()) break;
                    currentUrl = nextLoc.startsWith("http")
                        ? nextLoc
                        : (url.getProtocol() + "://" + url.getHost() + nextLoc);
                    continue;
                }
                if (status >= 200 && status < 300) {
                    long len = conn.getContentLengthLong();
                    if (len > 0) return len;
                }
                break;
            } catch (Exception ignored) {
                break;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return 0;
    }

    private String readUrlString(String urlStr) throws Exception {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(true);
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setUseCaches(false);
            conn.setRequestProperty("User-Agent", "SumNote-Android");
            conn.setRequestProperty("Cache-Control", "no-cache");
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) {
                throw new Exception("HTTP " + code);
            }
            StringBuilder sb = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line).append('\n');
                }
            }
            return sb.toString();
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    @PluginMethod
    public void fetchAnnouncement(PluginCall call) {
        String repo = call.getString("repo", "roopakgowravarapu/calci");
        new Thread(() -> {
            try {
                // Use Atom feed + immutable commit SHA to avoid GitHub API 60/hr limit and 5-min raw CDN cache
                String atom = readUrlString("https://github.com/" + repo + "/commits/main.atom?t=" + System.currentTimeMillis());
                Matcher m = Pattern.compile("Commit/([0-9a-f]{40})").matcher(atom);
                String jsonUrl = m.find()
                    ? "https://raw.githubusercontent.com/" + repo + "/" + m.group(1) + "/announcement.json"
                    : "https://raw.githubusercontent.com/" + repo + "/main/announcement.json?t=" + System.currentTimeMillis();

                String jsonBody = readUrlString(jsonUrl);
                JSObject ret = new JSObject(jsonBody);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Failed to fetch announcement: " + e.getMessage(), e);
            }
        }).start();
    }

    @PluginMethod
    public void checkLatestRelease(PluginCall call) {
        String repo = call.getString("repo", "roopakgowravarapu/calci");
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                // Follow redirect from /releases/latest to /releases/tag/vX.Y.Z (no API rate limit)
                String currentUrl = "https://github.com/" + repo + "/releases/latest";
                for (int i = 0; i < 5; i++) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(8000);
                    conn.setReadTimeout(8000);
                    conn.setUseCaches(false);
                    conn.setRequestProperty("User-Agent", "SumNote-Android");
                    int status = conn.getResponseCode();
                    if (status == HttpURLConnection.HTTP_MOVED_TEMP
                            || status == HttpURLConnection.HTTP_MOVED_PERM
                            || status == 307
                            || status == 308) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || loc.isEmpty()) break;
                        currentUrl = loc.startsWith("http") ? loc : "https://github.com" + loc;
                    } else {
                        conn.disconnect();
                        break;
                    }
                }

                Matcher tagMatcher = Pattern.compile("/releases/tag/([^/?#]+)").matcher(currentUrl);
                if (!tagMatcher.find()) {
                    throw new Exception("No published release found.");
                }
                String tagName = tagMatcher.group(1);
                String version = tagName.replaceFirst("^[vV]", "");
                String downloadUrl = "https://github.com/" + repo + "/releases/download/" + tagName + "/SumNote-" + tagName + ".apk";
                String releaseBody = "";
                String releaseDate = "";
                long assetSize = 0;

                // Try GitHub Releases API for tag metadata (body, published_at, APK asset size)
                try {
                    String apiJson = readUrlString("https://api.github.com/repos/" + repo + "/releases/tags/" + tagName);
                    JSONObject relObj = new JSONObject(apiJson);
                    if (!relObj.optBoolean("draft", false) && !relObj.optBoolean("prerelease", false)) {
                        releaseBody = relObj.optString("body", "");
                        String pubAt = relObj.optString("published_at", "");
                        if (pubAt.length() >= 10) {
                            releaseDate = pubAt.substring(0, 10);
                        }
                        JSONArray assets = relObj.optJSONArray("assets");
                        if (assets != null) {
                            for (int i = 0; i < assets.length(); i++) {
                                JSONObject asset = assets.optJSONObject(i);
                                if (asset != null && asset.optString("name", "").toLowerCase().endsWith(".apk")) {
                                    String assetUrl = asset.optString("browser_download_url", "");
                                    if (!assetUrl.isEmpty()) downloadUrl = assetUrl;
                                    long sz = asset.optLong("size", 0);
                                    if (sz > 0) assetSize = sz;
                                    break;
                                }
                            }
                        }
                    }
                } catch (Exception ignored) {
                }

                // Fallback to GitHub Release HTML page if API rate-limited or failed
                if (releaseBody.trim().isEmpty()) {
                    try {
                        String releaseHtml = readUrlString("https://github.com/" + repo + "/releases/tag/" + tagName);
                        releaseBody = extractReleaseNotesFromHtml(releaseHtml);
                        if (releaseDate.isEmpty()) {
                            Matcher dateMatcher = Pattern.compile("datetime=\"(\\d{4}-\\d{2}-\\d{2})").matcher(releaseHtml);
                            if (dateMatcher.find()) {
                                releaseDate = dateMatcher.group(1);
                            }
                        }
                    } catch (Exception ignored) {
                    }
                }

                if (assetSize <= 0) {
                    assetSize = resolveUrlSize(downloadUrl);
                }

                JSObject ret = new JSObject();
                ret.put("tagName", tagName);
                ret.put("latestVersion", version);
                ret.put("releaseDate", releaseDate);
                ret.put("releaseBody", releaseBody);
                ret.put("downloadUrl", downloadUrl);
                ret.put("assetSizeBytes", assetSize);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Could not check for updates: " + e.getMessage(), e);
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }
}
