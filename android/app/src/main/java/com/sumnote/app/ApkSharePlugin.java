package com.sumnote.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.List;

@CapacitorPlugin(name = "ApkShare")
public class ApkSharePlugin extends Plugin {

    private File prepareApkFile(Context context) throws Exception {
        ApplicationInfo appInfo = context.getApplicationInfo();
        String sourceDir = appInfo.sourceDir;

        if (sourceDir == null || sourceDir.isEmpty()) {
            throw new Exception("APK source directory not found on device.");
        }

        File srcFile = new File(sourceDir);
        if (!srcFile.exists() || !srcFile.canRead()) {
            throw new Exception("Cannot read source APK file at: " + sourceDir);
        }

        // Copy to cache as SumNote.apk so that WhatsApp & receiving apps show the clean APK filename
        File destFile = new File(context.getCacheDir(), "SumNote.apk");
        try (InputStream in = new FileInputStream(srcFile);
             OutputStream out = new FileOutputStream(destFile)) {
            byte[] buffer = new byte[32768];
            int bytesRead;
            while ((bytesRead = in.read(buffer)) != -1) {
                out.write(buffer, 0, bytesRead);
            }
            out.flush();
        }

        if (!destFile.exists() || destFile.length() == 0) {
            throw new Exception("Failed to prepare APK file for sharing.");
        }

        return destFile;
    }

    /**
     * Share APK directly via WhatsApp
     */
    @PluginMethod
    public void shareApkWhatsApp(PluginCall call) {
        try {
            Context context = getContext();
            PackageManager pm = context.getPackageManager();

            // Detect WhatsApp or WhatsApp Business
            String whatsappPkg = null;
            try {
                pm.getPackageInfo("com.whatsapp", PackageManager.GET_ACTIVITIES);
                whatsappPkg = "com.whatsapp";
            } catch (PackageManager.NameNotFoundException e1) {
                try {
                    pm.getPackageInfo("com.whatsapp.w4b", PackageManager.GET_ACTIVITIES);
                    whatsappPkg = "com.whatsapp.w4b";
                } catch (PackageManager.NameNotFoundException e2) {
                    whatsappPkg = null;
                }
            }

            if (whatsappPkg == null) {
                call.reject("WhatsApp is not installed on this device. Please use 'Share via Other Apps'.");
                return;
            }

            File destFile = prepareApkFile(context);
            Uri apkUri = FileProvider.getUriForFile(
                context,
                context.getPackageName() + ".fileprovider",
                destFile
            );

            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setPackage(whatsappPkg);
            shareIntent.setType("application/vnd.android.package-archive");
            shareIntent.putExtra(Intent.EXTRA_STREAM, apkUri);
            shareIntent.putExtra(
                Intent.EXTRA_TEXT,
                "Here is the SumNote APK (Cash Denomination Calculator). Install and count cash offline!"
            );
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            shareIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

            context.grantUriPermission(whatsappPkg, apkUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);

            getActivity().startActivity(shareIntent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to share APK via WhatsApp: " + e.getMessage(), e);
        }
    }

    /**
     * Share APK via system chooser (Telegram, Bluetooth, Quick Share, Gmail, etc.)
     */
    @PluginMethod
    public void shareApk(PluginCall call) {
        try {
            Context context = getContext();
            File destFile = prepareApkFile(context);

            Uri apkUri = FileProvider.getUriForFile(
                context,
                context.getPackageName() + ".fileprovider",
                destFile
            );

            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType("application/vnd.android.package-archive");
            shareIntent.putExtra(Intent.EXTRA_STREAM, apkUri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, "SumNote Application APK");
            shareIntent.putExtra(
                Intent.EXTRA_TEXT,
                "Here is the SumNote APK (Cash Denomination Calculator). Install and count cash offline!"
            );
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            List<ResolveInfo> resInfoList = context.getPackageManager().queryIntentActivities(
                shareIntent,
                PackageManager.MATCH_DEFAULT_ONLY
            );
            for (ResolveInfo resolveInfo : resInfoList) {
                String packageName = resolveInfo.activityInfo.packageName;
                context.grantUriPermission(packageName, apkUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            }

            Intent chooser = Intent.createChooser(shareIntent, "Share SumNote App (APK)");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(chooser);

            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to share APK: " + e.getMessage(), e);
        }
    }
}
