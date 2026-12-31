// Isolated New Year 2027 celebration activation and countdown helpers (IST-locked).

// Production window: Jan 1, 2027 00:00:00 IST -> Jan 2, 2027 00:00:00 IST
export const NY_PROD_START_MS = Date.parse('2027-01-01T00:00:00+05:30');
export const NY_PROD_END_MS = Date.parse('2027-01-02T00:00:00+05:30');

const PROD_SEEN_KEY = 'sumnote_ny2027_celebration_seen_v1';

export function getCelebrationWindow(): {
  startMs: number;
  endMs: number;
} {
  return {
    startMs: NY_PROD_START_MS,
    endMs: NY_PROD_END_MS,
  };
}

export function isWithinCelebrationWindow(
  nowMs: number = Date.now(),
  _unused?: boolean
): boolean {
  return nowMs >= NY_PROD_START_MS && nowMs < NY_PROD_END_MS;
}

export function hasSeenNewYearCelebration(): boolean {
  try {
    return localStorage.getItem(PROD_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markNewYearCelebrationSeen(): void {
  try {
    localStorage.setItem(PROD_SEEN_KEY, '1');
  } catch {
    // ignore storage write failures
  }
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
