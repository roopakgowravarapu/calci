import releasesData from '../../releases.json';
import { ReleaseMetadataEntry, ReleaseStatus } from '../types';

export interface InstalledVersionDescriptor {
  versionName: string;
  versionCode: number;
}

const VALID_STATUSES: ReleaseStatus[] = ['published', 'draft', 'development'];

function parseVersionSegments(version: string): {
  nums: number[];
  hasPrerelease: boolean;
} {
  const cleaned = String(version || '').trim().replace(/^v/i, '');
  const [corePart, prePart] = cleaned.split('-', 2);
  const base = corePart.split('+')[0];
  const nums = base
    .split('.')
    .map((part) => {
      const parsed = parseInt(part, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    });

  return {
    nums,
    hasPrerelease: Boolean(prePart && prePart.trim().length > 0),
  };
}

/**
 * Semantic version comparator supporting multi-digit segments (e.g. 1.10.0 > 1.4.5).
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const parsedA = parseVersionSegments(a);
  const parsedB = parseVersionSegments(b);
  const len = Math.max(parsedA.nums.length, parsedB.nums.length);

  for (let i = 0; i < len; i++) {
    const numA = parsedA.nums[i] ?? 0;
    const numB = parsedB.nums[i] ?? 0;
    if (numA > numB) return 1;
    if (numA < numB) return -1;
  }

  // Stable version ranks higher than same base version with a prerelease suffix
  if (parsedA.hasPrerelease !== parsedB.hasPrerelease) {
    return parsedA.hasPrerelease ? -1 : 1;
  }
  return 0;
}

export function normalizeReleaseEntry(raw: any): ReleaseMetadataEntry | null {
  if (!raw || typeof raw !== 'object') return null;

  const versionName = String(raw.versionName || raw.version || '')
    .trim()
    .replace(/^v/i, '');
  if (!versionName) return null;

  const rawCode = Number(raw.versionCode ?? raw.buildNumber ?? 0);
  const versionCode = Number.isFinite(rawCode) && rawCode > 0 ? Math.floor(rawCode) : 0;

  const rawStatus = String(raw.status || '').trim().toLowerCase() as ReleaseStatus;
  const status: ReleaseStatus = VALID_STATUSES.includes(rawStatus) ? rawStatus : 'draft';

  const changelog = Array.isArray(raw.changelog)
    ? raw.changelog
        .map((line: unknown) => String(line ?? '').trim())
        .filter((line: string) => line.length > 0)
    : [];

  const downloadUrl = String(raw.downloadUrl || raw.updateUrl || '').trim();
  const releaseDate = String(raw.releaseDate || '').trim();
  const assetSizeBytes =
    typeof raw.assetSizeBytes === 'number' && raw.assetSizeBytes > 0
      ? raw.assetSizeBytes
      : undefined;

  return {
    versionName,
    versionCode,
    releaseDate,
    status,
    changelog,
    downloadUrl,
    assetSizeBytes,
  };
}

export function normalizeReleaseCatalog(raw: unknown): ReleaseMetadataEntry[] {
  const list: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as any).releases)
      ? ((raw as any).releases as unknown[])
      : [];

  return list
    .map((item) => normalizeReleaseEntry(item))
    .filter((entry): entry is ReleaseMetadataEntry => entry !== null);
}

export function getPublishedReleases(
  catalog: ReleaseMetadataEntry[]
): ReleaseMetadataEntry[] {
  return catalog
    .filter((entry) => entry.status === 'published')
    .sort((a, b) => {
      const verDiff = compareVersions(b.versionName, a.versionName);
      if (verDiff !== 0) return verDiff;
      return b.versionCode - a.versionCode;
    });
}

export function getLatestPublishedRelease(
  catalog: ReleaseMetadataEntry[]
): ReleaseMetadataEntry | null {
  const published = getPublishedReleases(catalog);
  return published.length > 0 ? published[0] : null;
}

export function getBundledReleaseCatalog(): ReleaseMetadataEntry[] {
  return normalizeReleaseCatalog(releasesData);
}

export function findReleaseByVersion(
  versionName: string,
  catalog: ReleaseMetadataEntry[] = getBundledReleaseCatalog()
): ReleaseMetadataEntry | null {
  const cleanTarget = String(versionName || '').trim().replace(/^v/i, '');
  if (!cleanTarget) return null;
  const published = getPublishedReleases(catalog);
  return (
    published.find((entry) => compareVersions(entry.versionName, cleanTarget) === 0) ||
    null
  );
}

/**
 * Determines whether a release is strictly newer than the installed app.
 * Uses semantic version comparison first, then Android versionCode when versions match.
 */
export function isReleaseNewerThanInstalled(
  release: ReleaseMetadataEntry | null,
  installed: InstalledVersionDescriptor
): boolean {
  if (!release || release.status !== 'published') {
    return false;
  }

  const verCmp = compareVersions(release.versionName, installed.versionName);
  if (verCmp > 0) return true;
  if (verCmp < 0) return false;

  if (installed.versionCode > 0 && release.versionCode > 0) {
    return release.versionCode > installed.versionCode;
  }
  return false;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatReleaseDate(rawDate: string): string {
  const trimmed = String(rawDate || '').trim();
  if (!trimmed) return '';

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const year = isoMatch[1];
    const monthIdx = parseInt(isoMatch[2], 10) - 1;
    const day = isoMatch[3];
    const month = MONTH_NAMES[monthIdx];
    if (month) {
      return `${day} ${month} ${year}`;
    }
  }

  return trimmed;
}
