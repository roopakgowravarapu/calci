import { registerPlugin, Capacitor } from '@capacitor/core';

export type AnnouncementDisplayMode = 'always' | 'once' | 'custom';

export interface AnnouncementData {
  id: string;
  enabled: boolean;
  heading: string;
  subheading: string;
  body: string;
  displayMode: AnnouncementDisplayMode;
  customIntervalMinutes: number;
}

interface AnnouncementNativePlugin {
  fetchAnnouncement(options: { repo: string }): Promise<Partial<AnnouncementData>>;
}

const NativeAppUpdate = registerPlugin<AnnouncementNativePlugin>('AppUpdate');
const REPO = 'roopakgowravarapu/calci';
const RAW_ANNOUNCEMENT_URL = `https://raw.githubusercontent.com/${REPO}/main/announcement.json`;

const DISMISSED_ONCE_KEY = 'sumnote_ann_dismissed_once_id';
const DISMISSED_TIME_PREFIX = 'sumnote_ann_dismissed_at_';

function normalizeAnnouncement(raw: any): AnnouncementData | null {
  if (!raw || typeof raw !== 'object') return null;
  const displayMode: AnnouncementDisplayMode =
    raw.displayMode === 'once' || raw.displayMode === 'custom' ? raw.displayMode : 'always';

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : 'ann_default',
    enabled: Boolean(raw.enabled),
    heading: typeof raw.heading === 'string' ? raw.heading.trim() : '',
    subheading: typeof raw.subheading === 'string' ? raw.subheading.trim() : '',
    body: typeof raw.body === 'string' ? raw.body.trim() : '',
    displayMode,
    customIntervalMinutes:
      typeof raw.customIntervalMinutes === 'number' && raw.customIntervalMinutes > 0
        ? raw.customIntervalMinutes
        : 60,
  };
}

export async function fetchAnnouncement(): Promise<AnnouncementData | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const data = await NativeAppUpdate.fetchAnnouncement({ repo: REPO });
      return normalizeAnnouncement(data);
    } catch {
      return null;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${RAW_ANNOUNCEMENT_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return normalizeAnnouncement(data);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function shouldShowAnnouncement(
  ann: AnnouncementData | null,
  dismissedSessionId: string | null
): boolean {
  if (!ann || !ann.enabled || (!ann.heading && !ann.subheading && !ann.body)) {
    return false;
  }

  if (ann.displayMode === 'always') {
    return dismissedSessionId !== ann.id;
  }

  if (ann.displayMode === 'once') {
    try {
      return localStorage.getItem(DISMISSED_ONCE_KEY) !== ann.id;
    } catch {
      return dismissedSessionId !== ann.id;
    }
  }

  // custom interval
  try {
    const rawTs = localStorage.getItem(DISMISSED_TIME_PREFIX + ann.id);
    if (!rawTs) return true;
    const lastDismissed = Number(rawTs);
    if (!Number.isFinite(lastDismissed)) return true;
    const intervalMs = ann.customIntervalMinutes * 60 * 1000;
    return Date.now() - lastDismissed >= intervalMs;
  } catch {
    return dismissedSessionId !== ann.id;
  }
}

export function markAnnouncementDismissed(ann: AnnouncementData): void {
  try {
    if (ann.displayMode === 'once') {
      localStorage.setItem(DISMISSED_ONCE_KEY, ann.id);
    } else if (ann.displayMode === 'custom') {
      localStorage.setItem(DISMISSED_TIME_PREFIX + ann.id, String(Date.now()));
    }
  } catch {
    // ignore storage errors
  }
}
