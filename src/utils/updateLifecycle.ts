import { ReleaseMetadataEntry } from '../types';
import { compareVersions, InstalledVersionDescriptor } from './releaseMetadata';

export const UPDATE_RESUME_THROTTLE_MS = 5 * 60 * 1000;
export const NOTIFIED_VERSION_STORAGE_KEY = 'sumnote_notified_version';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface UpdateSummaryCheck {
  updateAvailable: boolean;
  latestVersion: string;
}

/**
 * Clears stale update notification tracking once the installed app catches up
 * to (or surpasses) the previously notified version, so future releases still notify.
 */
export function reconcileNotifiedVersion(
  installed: InstalledVersionDescriptor,
  storage: StorageLike | null
): void {
  if (!storage) return;
  try {
    const notified = storage.getItem(NOTIFIED_VERSION_STORAGE_KEY);
    if (notified && compareVersions(installed.versionName, notified) >= 0) {
      storage.removeItem(NOTIFIED_VERSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Determines whether background resume checking should proceed or wait for cooldown.
 */
export function shouldCheckOnResume(
  lastCheckedAt: number | null,
  now: number,
  force = false
): boolean {
  if (force) return true;
  if (!lastCheckedAt) return true;
  return now - lastCheckedAt >= UPDATE_RESUME_THROTTLE_MS;
}

/**
 * Determines whether the startup update pop-up should be shown.
 * - Shows whenever a valid update is available AND the user hasn't dismissed it for this session.
 * - If `forceOpen` is true (e.g. user tapped the Android update notification), always show if pending.
 */
export function shouldShowStartupUpdatePopup(
  result: UpdateSummaryCheck | null,
  dismissedSessionVersion: string | null,
  forceOpen = false
): boolean {
  if (!result || !result.updateAvailable) {
    return false;
  }
  if (forceOpen) {
    return true;
  }
  // Pressing "Later" suppresses re-opening for this version during the current launch session,
  // while still prompting again for a newer version or on the next fresh app launch.
  if (dismissedSessionVersion && compareVersions(result.latestVersion, dismissedSessionVersion) <= 0) {
    return false;
  }
  return true;
}

/**
 * Determines whether pressing Notification should trigger for this update.
 */
export function shouldSendUpdateNotification(
  latestRelease: ReleaseMetadataEntry | null,
  updateAvailable: boolean,
  storage: StorageLike | null
): boolean {
  if (!updateAvailable || !latestRelease || latestRelease.status !== 'published') {
    return false;
  }
  if (!storage) return true;
  try {
    return storage.getItem(NOTIFIED_VERSION_STORAGE_KEY) !== latestRelease.versionName;
  } catch {
    return true;
  }
}
