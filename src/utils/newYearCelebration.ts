// Isolated New Year 2027 celebration activation, countdown, and schedule helpers (IST-locked).

export const IS_NY_DEBUG_BUILD = ((import.meta as any).env?.VITE_NY_DEBUG) === 'true';

// Production window: Jan 1, 2027 00:00:00 IST -> Jan 2, 2027 00:00:00 IST
export const NY_PROD_START_MS = Date.parse('2027-01-01T00:00:00+05:30');
export const NY_PROD_END_MS = Date.parse('2027-01-02T00:00:00+05:30');
export const NY_DEBUG_START_MS = NY_PROD_START_MS;

const PROD_SEEN_KEY = 'sumnote_ny2027_celebration_seen_v1';
const CUSTOM_SCHEDULE_KEY = 'sumnote_ny2027_custom_schedule_ms_v1';
const CUSTOM_SEEN_KEY = 'sumnote_ny2027_custom_schedule_seen_v1';

export function getCustomScheduleMs(): number | null {
  try {
    const raw = localStorage.getItem(CUSTOM_SCHEDULE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setCustomScheduleMs(targetMs: number): void {
  try {
    localStorage.setItem(CUSTOM_SCHEDULE_KEY, String(Math.floor(targetMs)));
    localStorage.removeItem(CUSTOM_SEEN_KEY);
  } catch {
    // ignore storage failures
  }
}

export function clearCustomScheduleMs(): void {
  try {
    localStorage.removeItem(CUSTOM_SCHEDULE_KEY);
    localStorage.removeItem(CUSTOM_SEEN_KEY);
  } catch {
    // ignore storage failures
  }
}

export function getCelebrationWindow(_isDebug: boolean = IS_NY_DEBUG_BUILD): {
  startMs: number;
  endMs: number;
  isCustom: boolean;
} {
  const customStart = getCustomScheduleMs();
  if (customStart !== null) {
    return {
      startMs: customStart,
      endMs: Math.max(NY_PROD_END_MS, customStart + 24 * 60 * 60 * 1000),
      isCustom: true,
    };
  }
  return {
    startMs: NY_PROD_START_MS,
    endMs: NY_PROD_END_MS,
    isCustom: false,
  };
}

export function getCelebrationStorageKey(isCustom: boolean = getCustomScheduleMs() !== null): string {
  return isCustom ? CUSTOM_SEEN_KEY : PROD_SEEN_KEY;
}

export function isWithinCelebrationWindow(
  nowMs: number = Date.now(),
  isDebug: boolean = IS_NY_DEBUG_BUILD
): boolean {
  const { startMs, endMs } = getCelebrationWindow(isDebug);
  return nowMs >= startMs && nowMs < endMs;
}

export function hasSeenNewYearCelebration(
  _isDebug: boolean = IS_NY_DEBUG_BUILD
): boolean {
  try {
    const key = getCelebrationStorageKey();
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function markNewYearCelebrationSeen(
  _isDebug: boolean = IS_NY_DEBUG_BUILD
): void {
  try {
    const key = getCelebrationStorageKey();
    localStorage.setItem(key, '1');
  } catch {
    // ignore storage write failures
  }
}

export function resetDebugNewYearCelebration(): void {
  clearCustomScheduleMs();
}

export function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return days > 0 ? `${days}d ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}
