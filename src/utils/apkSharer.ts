import { registerPlugin, Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

interface ApkSharePluginInterface {
  shareApk(): Promise<void>;
}

// Register native Android plugin
const NativeApkShare = registerPlugin<ApkSharePluginInterface>('ApkShare');

export const GITHUB_RELEASES_URL =
  'https://github.com/roopa/SumNote/releases/latest';

export interface ShareApkResult {
  success: boolean;
  isWeb?: boolean;
  error?: string;
}

/**
 * Attempts to share the actual installed APK natively via FileProvider.
 * If running on web, or if native sharing fails, returns result so the UI
 * can seamlessly present the download link fallback.
 */
export async function shareInstalledApk(): Promise<ShareApkResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      await NativeApkShare.shareApk();
      return { success: true };
    } catch (err: any) {
      console.error('Native APK share failed:', err);
      return {
        success: false,
        isWeb: false,
        error: err?.message || 'Could not extract installed APK on this device.',
      };
    }
  }

  // Web fallback
  return {
    success: false,
    isWeb: true,
  };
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
      return false; // Copied to clipboard
    }
  } catch (e: any) {
    if (e?.name !== 'AbortError') {
      await navigator.clipboard.writeText(GITHUB_RELEASES_URL);
    }
    return false;
  }
}
