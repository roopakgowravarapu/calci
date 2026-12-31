// Isolated New Year 2027 celebration activation and persistence helpers (IST-locked).

export const IS_NY_DEBUG_BUILD = ((import.meta as any).env?.VITE_NY_DEBUG) === 'true';

// Production window: Jan 1, 2027 00:00:00 IST -> Jan 2, 2027 00:00:00 IST
export const NY_PROD_START_MS = Date.parse('2027-01-01T00:00:00+05:30');
export const NY_PROD_END_MS = Date.parse('2027-01-02T00:00:00+05:30');

// Debug test window aligned to Jan 1, 2027 00:00:00 IST
export const NY_DEBUG_START_MS = NY_PROD_START_MS;

const PROD_SEEN_KEY = 'sumnote_ny2027_celebration_seen_v1';
const DEBUG_SEEN_KEY = 'sumnote_ny2027_celebration_seen_debug_v1';

export function getCelebrationWindow(isDebug: boolean = IS_NY_DEBUG_BUILD): {
  startMs: number;
  endMs: number;
} {
  return {
    startMs: isDebug ? NY_DEBUG_START_MS : NY_PROD_START_MS,
    endMs: NY_PROD_END_MS,
  };
}

export function getCelebrationStorageKey(isDebug: boolean = IS_NY_DEBUG_BUILD): string {
  return isDebug ? DEBUG_SEEN_KEY : PROD_SEEN_KEY;
}

export function isWithinCelebrationWindow(
  nowMs: number = Date.now(),
  isDebug: boolean = IS_NY_DEBUG_BUILD
): boolean {
  const { startMs, endMs } = getCelebrationWindow(isDebug);
  return nowMs >= startMs && nowMs < endMs;
}

export function hasSeenNewYearCelebration(
  isDebug: boolean = IS_NY_DEBUG_BUILD
): boolean {
  try {
    return localStorage.getItem(getCelebrationStorageKey(isDebug)) === '1';
  } catch {
    return false;
  }
}

export function markNewYearCelebrationSeen(
  isDebug: boolean = IS_NY_DEBUG_BUILD
): void {
  try {
    localStorage.setItem(getCelebrationStorageKey(isDebug), '1');
  } catch {
    // ignore storage write failures
  }
}

export function resetDebugNewYearCelebration(): void {
  if (!IS_NY_DEBUG_BUILD) return;
  try {
    localStorage.removeItem(DEBUG_SEEN_KEY);
  } catch {
    // ignore storage failures
  }
}
