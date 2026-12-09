import { registerPlugin, Capacitor, PluginListenerHandle } from '@capacitor/core';

export interface InstalledVersionInfo {
  versionName: string;
  versionCode: number;
}

export interface UpdateProgressEvent {
  progress: number;
  downloadedBytes: number;
  totalBytes: number;
}

interface AppUpdatePluginInterface {
  getInstalledVersion(): Promise<InstalledVersionInfo>;
  downloadAndInstallApk(options: { url: string }): Promise<void>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  showUpdateNotification(options: {
    version: string;
    title?: string;
    body?: string;
  }): Promise<{ shown: boolean }>;
  checkLatestRelease(options: { repo: string }): Promise<{
    tagName: string;
    latestVersion: string;
    downloadUrl: string;
    assetSizeBytes: number;
  }>;
  addListener(
    eventName: 'updateProgress',
    listenerFunc: (event: UpdateProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

const NativeAppUpdate = registerPlugin<AppUpdatePluginInterface>('AppUpdate');

export const DEFAULT_GITHUB_REPO = 'roopakgowravarapu/calci';
export const FALLBACK_APP_VERSION = '1.2.8';
const REPO_STORAGE_KEY = 'sumnote_update_repo';

export function getUpdateRepo(): string {
  try {
    const saved = localStorage.getItem(REPO_STORAGE_KEY);
    if (saved && saved.trim().includes('/')) {
      return saved.trim();
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_GITHUB_REPO;
}

export function setUpdateRepo(repo: string): void {
  try {
    const cleaned = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
    if (cleaned.includes('/')) {
      localStorage.setItem(REPO_STORAGE_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
}

export async function getCurrentAppVersion(): Promise<InstalledVersionInfo> {
  if (Capacitor.isNativePlatform()) {
    try {
      return await NativeAppUpdate.getInstalledVersion();
    } catch {
      return { versionName: FALLBACK_APP_VERSION, versionCode: 1 };
    }
  }
  return { versionName: FALLBACK_APP_VERSION, versionCode: 1 };
}

/**
 * Compares two version strings like "1.0", "v1.0.2", "1.1.0".
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const cleanA = a.replace(/^v/i, '').split(/[-+]/)[0].split('.').map((n) => parseInt(n, 10) || 0);
  const cleanB = b.replace(/^v/i, '').split(/[-+]/)[0].split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(cleanA.length, cleanB.length);

  for (let i = 0; i < len; i++) {
    const numA = cleanA[i] ?? 0;
    const numB = cleanB[i] ?? 0;
    if (numA > numB) return 1;
    if (numA < numB) return -1;
  }
  return 0;
}

export interface UpdateCheckResult {
  updateAvailable: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseName: string;
  releaseNotes: string;
  downloadUrl: string | null;
  assetSizeBytes: number | null;
  releasePageUrl: string;
}

function sanitizeReleaseNotes(raw: string): string {
  const cleaned = (raw || '')
    .split(/\r?\n/)
    .filter((line) => !/full changelog/i.test(line))
    .map((line) => line.replace(/https?:\/\/\S+/gi, '').trim())
    .filter((line) => line.length > 0 && line !== '-' && line !== '*')
    .join('\n')
    .trim();

  return cleaned || 'Includes performance improvements, bug fixes, and the latest updates.';
}

export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  const { versionName: currentVersion } = await getCurrentAppVersion();
  const repo = getUpdateRepo();

  // On Android native, use redirect-based check (no GitHub API 60/hr rate limit)
  if (Capacitor.isNativePlatform()) {
    try {
      const nativeRes = await NativeAppUpdate.checkLatestRelease({ repo });
      const latestVersion = nativeRes.latestVersion || currentVersion;
      return {
        updateAvailable: compareVersions(latestVersion, currentVersion) > 0,
        currentVersion,
        latestVersion,
        releaseName: `SumNote v${latestVersion}`,
        releaseNotes: 'Includes performance improvements, bug fixes, and the latest updates.',
        downloadUrl: nativeRes.downloadUrl || null,
        assetSizeBytes: nativeRes.assetSizeBytes > 0 ? nativeRes.assetSizeBytes : null,
        releasePageUrl: '',
      };
    } catch {
      throw new Error('Could not check for updates. Please check your internet connection.');
    }
  }

  const apiUrl = `https://api.github.com/repos/${repo}/releases/latest?t=${Date.now()}`;

  const response = await fetch(apiUrl, {
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github.v3+json',
    },
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('No updates available right now.');
    }
    throw new Error('Could not check for updates. Please try again.');
  }

  const data = await response.json();
  const tagName: string = data.tag_name || data.name || currentVersion;
  const latestVersion = tagName.replace(/^v/i, '');
  const assets: Array<{ name: string; browser_download_url: string; size: number }> =
    Array.isArray(data.assets) ? data.assets : [];

  const apkAsset =
    assets.find((a) => a.name.toLowerCase().endsWith('.apk')) || null;

  return {
    updateAvailable: compareVersions(latestVersion, currentVersion) > 0,
    currentVersion,
    latestVersion,
    releaseName: `SumNote v${latestVersion}`,
    releaseNotes: sanitizeReleaseNotes(data.body || ''),
    downloadUrl: apkAsset ? apkAsset.browser_download_url : null,
    assetSizeBytes: apkAsset ? apkAsset.size : null,
    releasePageUrl: '',
  };
}

export async function downloadAndInstallAppUpdate(
  downloadUrl: string,
  onProgress?: (progress: UpdateProgressEvent) => void
): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  let listener: PluginListenerHandle | null = null;
  if (onProgress) {
    listener = await NativeAppUpdate.addListener('updateProgress', onProgress);
  }

  try {
    await NativeAppUpdate.downloadAndInstallApk({ url: downloadUrl });
  } finally {
    if (listener) {
      await listener.remove().catch(() => {});
    }
  }
}

export function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(2)} MB`;
}

const NOTIFIED_VERSION_KEY = 'sumnote_notified_version';

export async function notifyIfUpdateAvailable(
  res: UpdateCheckResult
): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || !res.updateAvailable) {
    return false;
  }

  try {
    const lastNotified = localStorage.getItem(NOTIFIED_VERSION_KEY);
    if (lastNotified === res.latestVersion) {
      return false;
    }

    const perm = await NativeAppUpdate.requestNotificationPermission();
    if (!perm?.granted) {
      return false;
    }

    const notif = await NativeAppUpdate.showUpdateNotification({
      version: res.latestVersion,
      title: `SumNote v${res.latestVersion} Available`,
      body: 'A new update is ready. Tap to open SumNote and install.',
    });

    if (notif?.shown) {
      localStorage.setItem(NOTIFIED_VERSION_KEY, res.latestVersion);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function checkAndNotifyForUpdate(): Promise<UpdateCheckResult | null> {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  try {
    await NativeAppUpdate.requestNotificationPermission();
    const res = await checkForAppUpdate();
    await notifyIfUpdateAvailable(res);
    return res;
  } catch {
    // Silent background check; ignore offline errors
    return null;
  }
}
