import { registerPlugin, Capacitor, PluginListenerHandle } from '@capacitor/core';
import { ReleaseMetadataEntry } from '../types';
import {
  compareVersions,
  findReleaseByVersion,
  formatReleaseDate,
  getApprovedStableRelease,
  getBundledReleaseCatalog,
  getLatestPublishedRelease,
  isInstalledReleaseWithdrawn,
  isReleaseNewerThanInstalled,
  normalizeReleaseCatalog,
  validateReleaseForDownload,
} from './releaseMetadata';
import {
  NOTIFIED_VERSION_STORAGE_KEY,
  reconcileNotifiedVersion,
  shouldSendUpdateNotification,
  StorageLike,
} from './updateLifecycle';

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
  consumePendingUpdateIntent(): Promise<{ openUpdate: boolean }>;
  fetchReleaseCatalog(options: { repo: string }): Promise<{
    releases?: unknown[];
    resolvedAssetSizeBytes?: number;
  }>;
  downloadAndInstallApk(options: { url: string; sha256?: string }): Promise<void>;
  checkNotificationPermission(): Promise<{ granted: boolean }>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  showUpdateNotification(options: {
    version: string;
    title?: string;
    body?: string;
    downloadUrl?: string;
    sha256?: string;
  }): Promise<{ shown: boolean }>;
  cancelUpdateNotification(): Promise<void>;
  setImmersiveFullscreen(options: { enabled: boolean }): Promise<void>;
  checkLatestRelease(options: { repo: string }): Promise<{
    tagName: string;
    latestVersion: string;
    releaseDate?: string;
    releaseBody?: string;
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
export const FALLBACK_APP_VERSION = '2.0.0';
const REPO_STORAGE_KEY = 'sumnote_update_repo';

export { compareVersions };

function getSafeStorage(): StorageLike | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function getUpdateRepo(): string {
  const store = getSafeStorage();
  if (store) {
    try {
      const saved = store.getItem(REPO_STORAGE_KEY);
      if (saved && saved.trim().includes('/')) {
        return saved.trim();
      }
    } catch {
      // ignore storage errors
    }
  }
  return DEFAULT_GITHUB_REPO;
}

export function setUpdateRepo(repo: string): void {
  const store = getSafeStorage();
  if (!store) return;
  try {
    const cleaned = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
    if (cleaned.includes('/')) {
      store.setItem(REPO_STORAGE_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
}

export function getInstalledFallbackInfo(): InstalledVersionInfo {
  const bundledMatch = findReleaseByVersion(FALLBACK_APP_VERSION);
  return {
    versionName: FALLBACK_APP_VERSION,
    versionCode: bundledMatch?.versionCode ?? 19,
  };
}

export async function getCurrentAppVersion(): Promise<InstalledVersionInfo> {
  if (Capacitor.isNativePlatform()) {
    try {
      const info = await NativeAppUpdate.getInstalledVersion();
      reconcileNotifiedVersion(info, getSafeStorage());
      return info;
    } catch {
      return getInstalledFallbackInfo();
    }
  }
  const fallback = getInstalledFallbackInfo();
  reconcileNotifiedVersion(fallback, getSafeStorage());
  return fallback;
}

export async function consumePendingNotificationOpen(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await NativeAppUpdate.consumePendingUpdateIntent();
    return Boolean(res?.openUpdate);
  } catch {
    return false;
  }
}

export interface UpdateCheckResult {
  updateAvailable: boolean;
  currentVersion: string;
  currentVersionCode: number;
  latestVersion: string;
  latestVersionCode: number;
  releaseDate: string;
  rawReleaseDate: string;
  releaseName: string;
  changelog: string[];
  releaseNotes: string;
  downloadUrl: string | null;
  assetSizeBytes: number | null;
  releasePageUrl: string;
  latestRelease: ReleaseMetadataEntry | null;
  installedRelease: ReleaseMetadataEntry | null;
  isInstalledWithdrawn: boolean;
  isCorrectiveUpdate: boolean;
  isMandatory: boolean;
  source: 'remote-catalog' | 'github-release' | 'mock';
}

export interface UpdateCheckOverrides {
  installed?: InstalledVersionInfo;
  remoteCatalog?: unknown;
  isNative?: boolean;
  fetchFn?: typeof fetch;
  nativePlugin?: AppUpdatePluginInterface;
}

function parseChangelogFromGitHubBody(rawBody: string): string[] {
  return (rawBody || '')
    .split(/\r?\n/)
    .filter((line) => !/full changelog/i.test(line) && !/^\*\*what'?s new in version/i.test(line.trim()))
    .map((line) =>
      line
        .replace(/^\s*[-*•]\s*/, '')
        .replace(/https?:\/\/\S+/gi, '')
        .trim()
    )
    .filter((line) => line.length > 0 && !/^what'?s new in version/i.test(line));
}

function buildResult(
  installed: InstalledVersionInfo,
  latest: ReleaseMetadataEntry | null,
  catalog: ReleaseMetadataEntry[],
  source: UpdateCheckResult['source'],
  fallbackSizeBytes?: number | null
): UpdateCheckResult {
  const installedRelease = findReleaseByVersion(installed.versionName, catalog)
    || findReleaseByVersion(installed.versionName);

  const effectiveLatest = latest || installedRelease;
  const updateAvailable = latest ? isReleaseNewerThanInstalled(latest, installed) : false;
  const isInstalledWithdrawn = isInstalledReleaseWithdrawn(installed, catalog, latest);
  const isCorrectiveUpdate = Boolean(
    updateAvailable &&
      latest &&
      (isInstalledWithdrawn || compareVersions(latest.versionName, installed.versionName) <= 0)
  );

  const latestVersion = effectiveLatest?.versionName || installed.versionName;
  const latestVersionCode = effectiveLatest?.versionCode || installed.versionCode;
  const rawReleaseDate = effectiveLatest?.releaseDate || '';
  const releaseDate = formatReleaseDate(rawReleaseDate);
  const changelog =
    effectiveLatest?.changelog && effectiveLatest.changelog.length > 0
      ? effectiveLatest.changelog
      : [];

  return {
    updateAvailable,
    currentVersion: installed.versionName,
    currentVersionCode: installed.versionCode,
    latestVersion,
    latestVersionCode,
    releaseDate,
    rawReleaseDate,
    releaseName: `SumNote v${latestVersion}`,
    changelog,
    releaseNotes: changelog.map((c) => `• ${c}`).join('\n'),
    downloadUrl: latest?.downloadUrl || null,
    assetSizeBytes:
      latest?.assetSizeBytes ??
      (fallbackSizeBytes && fallbackSizeBytes > 0 ? fallbackSizeBytes : null),
    releasePageUrl: '',
    latestRelease: effectiveLatest,
    installedRelease,
    isInstalledWithdrawn,
    isCorrectiveUpdate,
    isMandatory: Boolean(updateAvailable && latest?.mandatory),
    source,
  };
}

async function fetchJsonWithTimeout(
  url: string,
  fetchFn: typeof fetch,
  timeoutMs = 6000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkForAppUpdate(
  overrides?: UpdateCheckOverrides
): Promise<UpdateCheckResult> {
  const installed = overrides?.installed ?? (await getCurrentAppVersion());
  reconcileNotifiedVersion(installed, getSafeStorage());

  // 1. Test / Mock catalog injection (never used unless explicitly provided)
  if (overrides && 'remoteCatalog' in overrides) {
    const mockCatalog = normalizeReleaseCatalog(overrides.remoteCatalog);
    const approved = getApprovedStableRelease(overrides.remoteCatalog);
    return buildResult(installed, approved, mockCatalog, 'mock');
  }

  const repo = getUpdateRepo();
  const isNative = overrides?.isNative ?? Capacitor.isNativePlatform();
  const nativeBridge = overrides?.nativePlugin ?? NativeAppUpdate;
  const bundledCatalog = getBundledReleaseCatalog();

  // 2. Native Android path: prefer remote centralized releases.json, fallback to GitHub Release tag/API/HTML
  if (isNative) {
    try {
      const rawCatalog = await nativeBridge.fetchReleaseCatalog({ repo });
      const catalog = normalizeReleaseCatalog(rawCatalog);
      const approved = getApprovedStableRelease(rawCatalog) || getLatestPublishedRelease(catalog);
      if (approved) {
        const resolvedSize =
          typeof rawCatalog?.resolvedAssetSizeBytes === 'number' &&
          rawCatalog.resolvedAssetSizeBytes > 0
            ? rawCatalog.resolvedAssetSizeBytes
            : null;
        const result = buildResult(
          installed,
          approved,
          catalog,
          'remote-catalog',
          resolvedSize
        );
        if (!result.updateAvailable) {
          nativeBridge.cancelUpdateNotification?.().catch(() => {});
        }
        return result;
      }
    } catch {
      // Remote releases.json unreachable or offline; fall back to GitHub Release check
    }

    try {
      const nativeRes = await nativeBridge.checkLatestRelease({ repo });
      const latestVersion = (nativeRes.latestVersion || installed.versionName).replace(/^v/i, '');
      const parsedBodyChangelog = parseChangelogFromGitHubBody(nativeRes.releaseBody || '');
      const catalogMatch = findReleaseByVersion(latestVersion, bundledCatalog);

      const fallbackEntry: ReleaseMetadataEntry = {
        versionName: latestVersion,
        versionCode: catalogMatch?.versionCode ?? 0,
        releaseDate: nativeRes.releaseDate || catalogMatch?.releaseDate || '',
        status: 'published',
        changelog:
          parsedBodyChangelog.length > 0
            ? parsedBodyChangelog
            : catalogMatch?.changelog || [],
        downloadUrl: nativeRes.downloadUrl || catalogMatch?.downloadUrl || '',
        assetSizeBytes:
          nativeRes.assetSizeBytes > 0
            ? nativeRes.assetSizeBytes
            : catalogMatch?.assetSizeBytes,
      };

      return buildResult(
        installed,
        fallbackEntry,
        bundledCatalog,
        'github-release',
        nativeRes.assetSizeBytes
      );
    } catch {
      throw new Error('Could not check for updates. Please check your internet connection.');
    }
  }

  // 3. Web / PWA path: try remote centralized releases.json first, then GitHub API (published only)
  const fetchImpl = overrides?.fetchFn ?? fetch;
  const rawCatalogUrl = `https://raw.githubusercontent.com/${repo}/main/releases.json?t=${Date.now()}`;

  try {
    const rawRes = await fetchJsonWithTimeout(rawCatalogUrl, fetchImpl, 6000);
    if (rawRes.ok) {
      const json = await rawRes.json();
      const catalog = normalizeReleaseCatalog(json);
      const approved = getApprovedStableRelease(json) || getLatestPublishedRelease(catalog);
      if (approved) {
        return buildResult(installed, approved, catalog, 'remote-catalog');
      }
    }
  } catch {
    // Fall back to GitHub Releases API below
  }

  const apiUrl = `https://api.github.com/repos/${repo}/releases/latest?t=${Date.now()}`;
  let response: Response;
  try {
    response = await fetchJsonWithTimeout(apiUrl, fetchImpl, 7000);
  } catch {
    throw new Error('Could not check for updates. Please check your internet connection.');
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('No published updates found right now.');
    }
    throw new Error('Could not check for updates. Please try again.');
  }

  const data = await response.json();
  if (data.draft || data.prerelease) {
    return buildResult(installed, null, bundledCatalog, 'github-release');
  }

  const tagName: string = data.tag_name || data.name || installed.versionName;
  const latestVersion = tagName.replace(/^v/i, '');
  const assets: Array<{ name: string; browser_download_url: string; size: number }> =
    Array.isArray(data.assets) ? data.assets : [];

  const apkAsset =
    assets.find((a) => a.name.toLowerCase().endsWith('.apk')) || null;

  const catalogMatch = findReleaseByVersion(latestVersion, bundledCatalog);
  const parsedBodyChangelog = parseChangelogFromGitHubBody(data.body || '');

  const ghEntry: ReleaseMetadataEntry = {
    versionName: latestVersion,
    versionCode: catalogMatch?.versionCode ?? 0,
    releaseDate: catalogMatch?.releaseDate || (data.published_at ? String(data.published_at).slice(0, 10) : ''),
    status: 'published',
    changelog:
      catalogMatch && catalogMatch.changelog.length > 0
        ? catalogMatch.changelog
        : parsedBodyChangelog,
    downloadUrl: apkAsset
      ? apkAsset.browser_download_url
      : catalogMatch?.downloadUrl || '',
    assetSizeBytes: apkAsset ? apkAsset.size : catalogMatch?.assetSizeBytes,
  };

  return buildResult(
    installed,
    ghEntry,
    bundledCatalog,
    'github-release',
    apkAsset ? apkAsset.size : null
  );
}

export async function revalidateReleaseBeforeDownload(
  targetVersion: string,
  downloadUrl: string,
  overrides?: UpdateCheckOverrides
): Promise<ReleaseMetadataEntry> {
  if (overrides && 'remoteCatalog' in overrides) {
    const mockCatalog = normalizeReleaseCatalog(overrides.remoteCatalog);
    const check = validateReleaseForDownload(targetVersion, downloadUrl, mockCatalog);
    if (!check.valid || !check.release) {
      throw new Error(check.reason || 'This release is no longer available.');
    }
    return check.release;
  }

  const repo = getUpdateRepo();
  const isNative = overrides?.isNative ?? Capacitor.isNativePlatform();
  const nativeBridge = overrides?.nativePlugin ?? NativeAppUpdate;

  if (isNative) {
    const rawCatalog = await nativeBridge.fetchReleaseCatalog({ repo });
    const catalog = normalizeReleaseCatalog(rawCatalog);
    const check = validateReleaseForDownload(targetVersion, downloadUrl, catalog);
    if (!check.valid || !check.release) {
      await nativeBridge.cancelUpdateNotification().catch(() => {});
      throw new Error(check.reason || 'This release was withdrawn and cannot be installed.');
    }
    return check.release;
  }

  const fetchImpl = overrides?.fetchFn ?? fetch;
  const rawCatalogUrl = `https://raw.githubusercontent.com/${repo}/main/releases.json?t=${Date.now()}`;
  const rawRes = await fetchJsonWithTimeout(rawCatalogUrl, fetchImpl, 6000);
  if (!rawRes.ok) {
    throw new Error('Could not verify release availability. Please try again.');
  }
  const json = await rawRes.json();
  const catalog = normalizeReleaseCatalog(json);
  const check = validateReleaseForDownload(targetVersion, downloadUrl, catalog);
  if (!check.valid || !check.release) {
    throw new Error(check.reason || 'This release was withdrawn and cannot be installed.');
  }
  return check.release;
}

export async function downloadAndInstallAppUpdate(
  downloadUrl: string,
  onProgress?: (progress: UpdateProgressEvent) => void,
  options?: { versionName?: string; expectedSha256?: string; skipRevalidation?: boolean }
): Promise<void> {
  let verifiedSha256 = options?.expectedSha256;
  if (options?.versionName && !options?.skipRevalidation) {
    const verified = await revalidateReleaseBeforeDownload(options.versionName, downloadUrl);
    if (verified.sha256) {
      verifiedSha256 = verified.sha256;
    }
  }

  if (!Capacitor.isNativePlatform()) {
    // Initiate direct APK download without opening a dead tab when possible
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = '';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  let listener: PluginListenerHandle | null = null;
  if (onProgress) {
    listener = await NativeAppUpdate.addListener('updateProgress', onProgress);
  }

  try {
    await NativeAppUpdate.downloadAndInstallApk({
      url: downloadUrl,
      sha256: verifiedSha256,
    });
  } finally {
    if (listener) {
      await listener.remove().catch(() => {});
    }
  }
}

export async function setNativeImmersiveFullscreen(enabled: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await NativeAppUpdate.setImmersiveFullscreen({ enabled });
  } catch {
    // ignore on older/web environments
  }
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(2)} MB`;
}

export async function notifyIfUpdateAvailable(
  res: UpdateCheckResult,
  options?: { promptForPermission?: boolean }
): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || !res.updateAvailable) {
    return false;
  }

  const store = getSafeStorage();
  if (!shouldSendUpdateNotification(res.latestRelease, res.updateAvailable, store)) {
    return false;
  }

  try {
    const perm = options?.promptForPermission
      ? await NativeAppUpdate.requestNotificationPermission()
      : await NativeAppUpdate.checkNotificationPermission();
    if (!perm?.granted) {
      return false;
    }

    const notif = await NativeAppUpdate.showUpdateNotification({
      version: res.latestVersion,
      title: res.isCorrectiveUpdate
        ? `SumNote v${res.latestVersion} Corrective Update`
        : `SumNote v${res.latestVersion} Available`,
      body:
        res.changelog.length > 0
          ? res.changelog[0]
          : 'A new update is ready. Tap to open SumNote and install.',
      downloadUrl: res.downloadUrl || undefined,
      sha256: res.latestRelease?.sha256 || undefined,
    });

    if (notif?.shown && store) {
      store.setItem(NOTIFIED_VERSION_STORAGE_KEY, res.latestVersion);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
