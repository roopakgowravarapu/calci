import { registerPlugin, Capacitor } from '@capacitor/core';

export type AnnouncementDisplayMode = 'always' | 'once' | 'custom';
export type AnnouncementPosition = 'top' | 'center' | 'bottom';
export type AnnouncementFontFamily = 'sans' | 'serif' | 'mono';
export type AnnouncementTextAlign = 'left' | 'center' | 'right';

export interface AnnouncementLink {
  label: string;
  url: string;
}

export interface TextStyleConfig {
  fontSize: number;
  fontFamily: AnnouncementFontFamily;
  fontWeight: '400' | '500' | '600' | '700' | '800';
  fontStyle: 'normal' | 'italic';
  color: string;
  textAlign: AnnouncementTextAlign;
}

export interface AnnouncementData {
  id: string;
  enabled: boolean;
  heading: string;
  subheading: string;
  body: string;
  displayMode: AnnouncementDisplayMode;
  customIntervalMinutes: number;
  allowDismiss: boolean;
  position: AnnouncementPosition;
  links: AnnouncementLink[];
  styles: {
    heading: TextStyleConfig;
    subheading: TextStyleConfig;
    body: TextStyleConfig;
  };
}

interface AnnouncementNativePlugin {
  fetchAnnouncement(options: { repo: string }): Promise<Partial<AnnouncementData>>;
}

const NativeAppUpdate = registerPlugin<AnnouncementNativePlugin>('AppUpdate');
const REPO = 'roopakgowravarapu/calci';
const RAW_ANNOUNCEMENT_URL = `https://raw.githubusercontent.com/${REPO}/main/announcement.json`;

const DISMISSED_ONCE_KEY = 'sumnote_ann_dismissed_once_id';
const DISMISSED_TIME_PREFIX = 'sumnote_ann_dismissed_at_';

const DEFAULT_STYLES: AnnouncementData['styles'] = {
  heading: {
    fontSize: 18,
    fontFamily: 'sans',
    fontWeight: '700',
    fontStyle: 'normal',
    color: '#172033',
    textAlign: 'left',
  },
  subheading: {
    fontSize: 13,
    fontFamily: 'sans',
    fontWeight: '500',
    fontStyle: 'normal',
    color: '#6B7280',
    textAlign: 'left',
  },
  body: {
    fontSize: 13,
    fontFamily: 'sans',
    fontWeight: '400',
    fontStyle: 'normal',
    color: '#202631',
    textAlign: 'left',
  },
};

function normalizeStyle(raw: any, fallback: TextStyleConfig): TextStyleConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const fontFamily: AnnouncementFontFamily =
    raw.fontFamily === 'serif' || raw.fontFamily === 'mono' ? raw.fontFamily : 'sans';
  const textAlign: AnnouncementTextAlign =
    raw.textAlign === 'center' || raw.textAlign === 'right' ? raw.textAlign : 'left';
  const fontStyle = raw.fontStyle === 'italic' ? 'italic' : 'normal';
  const allowedWeights = ['400', '500', '600', '700', '800'];
  const fontWeight = allowedWeights.includes(String(raw.fontWeight))
    ? (String(raw.fontWeight) as TextStyleConfig['fontWeight'])
    : fallback.fontWeight;
  const fontSize =
    typeof raw.fontSize === 'number' && raw.fontSize >= 10 && raw.fontSize <= 40
      ? raw.fontSize
      : fallback.fontSize;
  const color =
    typeof raw.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.color.trim())
      ? raw.color.trim()
      : fallback.color;

  return { fontSize, fontFamily, fontWeight, fontStyle, color, textAlign };
}

function normalizeAnnouncement(raw: any): AnnouncementData | null {
  if (!raw || typeof raw !== 'object') return null;
  const displayMode: AnnouncementDisplayMode =
    raw.displayMode === 'once' || raw.displayMode === 'custom' ? raw.displayMode : 'always';
  const position: AnnouncementPosition =
    raw.position === 'top' || raw.position === 'bottom' ? raw.position : 'center';

  const links: AnnouncementLink[] = Array.isArray(raw.links)
    ? raw.links
        .filter(
          (l: any) =>
            l &&
            typeof l.label === 'string' &&
            l.label.trim().length > 0 &&
            typeof l.url === 'string' &&
            /^https?:\/\//i.test(l.url.trim())
        )
        .map((l: any) => ({ label: l.label.trim(), url: l.url.trim() }))
    : [];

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
    allowDismiss: raw.allowDismiss !== false,
    position,
    links,
    styles: {
      heading: normalizeStyle(raw.styles?.heading, DEFAULT_STYLES.heading),
      subheading: normalizeStyle(raw.styles?.subheading, DEFAULT_STYLES.subheading),
      body: normalizeStyle(raw.styles?.body, DEFAULT_STYLES.body),
    },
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
  if (!ann || !ann.enabled) {
    return false;
  }

  const hasContent = Boolean(ann.heading || ann.subheading || ann.body || ann.links.length > 0);
  if (!hasContent) return false;

  // Non-dismissible announcements always show while enabled
  if (!ann.allowDismiss) {
    return true;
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
  if (!ann.allowDismiss) return;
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
