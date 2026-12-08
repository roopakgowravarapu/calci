import { registerPlugin, Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

interface ApkSharePluginInterface {
  shareApk(): Promise<void>;
  shareApkWhatsApp(): Promise<void>;
}

const NativeApkShare = registerPlugin<ApkSharePluginInterface>('ApkShare');

export const GITHUB_RELEASES_URL =
  'https://github.com/roopakgowravarapu/calci/releases/latest';

export interface ShareApkResult {
  success: boolean;
  isWeb?: boolean;
  error?: string;
}

/**
 * Share APK directly via WhatsApp
 */
export async function shareApkViaWhatsApp(): Promise<ShareApkResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      await NativeApkShare.shareApkWhatsApp();
      return { success: true };
    } catch (err: any) {
      console.error('WhatsApp APK share failed:', err);
      return {
        success: false,
        isWeb: false,
        error: err?.message || 'Could not launch WhatsApp.',
      };
    }
  }

  return { success: false, isWeb: true };
}

/**
 * Share APK via system chooser (Telegram, Bluetooth, Quick Share, Gmail, etc.)
 */
export async function shareApkViaOtherApps(): Promise<ShareApkResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      await NativeApkShare.shareApk();
      return { success: true };
    } catch (err: any) {
      console.error('System APK share failed:', err);
      return {
        success: false,
        isWeb: false,
        error: err?.message || 'Could not share APK on this device.',
      };
    }
  }

  return { success: false, isWeb: true };
}

/**
 * Share the GitHub Releases link if APK cannot be shared directly.
 */
export async function shareGitHubReleaseLink(): Promise<boolean> {
  const shareData = {
    title: 'Download SumNote APK',
    text: 'Download SumNote – Premium Mobile Cash Denomination Calculator for Android:\n' + GITHUB_RELEASES_URL,
    url: GITHUB_RELEASES_URL,
  };

  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({
        title: shareData.title,
        text: shareData.text,
        dialogTitle: 'Share SumNote Download Link',
      });
      return true;
    } else if (navigator.share) {
      await navigator.share(shareData);
      return true;
    } else {
      await navigator.clipboard.writeText(GITHUB_RELEASES_URL);
      return false;
    }
  } catch (e: any) {
    if (e?.name !== 'AbortError') {
      await navigator.clipboard.writeText(GITHUB_RELEASES_URL);
    }
    return false;
  }
}
