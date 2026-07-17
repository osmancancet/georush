import * as Haptics from 'expo-haptics';

/**
 * Thin, crash-proof wrapper around expo-haptics. Every call is fire-and-forget
 * and swallows errors so unsupported platforms (web / some emulators) are no-ops.
 *
 * Each kind is throttled: a 3-coin cluster is consumed in ~230ms, and three
 * Taptic pulses that close together read as mush anyway — one crisp tick feels
 * better and keeps the native calls off the frame budget. Mirrors the same
 * guard `sound.ts` uses for playback.
 */
const THROTTLE_MS = 60;
const lastFired: Record<string, number> = {};
let disabled = false;

/** Driven by the persisted `hapticsOff` flag from the store. */
export function setHapticsEnabled(enabled: boolean): void {
  disabled = !enabled;
}

function safe(kind: string, run: () => Promise<unknown>): void {
  if (disabled) return;
  const now = Date.now();
  if (now - (lastFired[kind] ?? 0) < THROTTLE_MS) return;
  lastFired[kind] = now;
  try {
    run().catch(() => {});
  } catch {
    // ignore
  }
}

export const haptics = {
  light: () => safe('light', () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => safe('medium', () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  heavy: () => safe('heavy', () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  success: () => safe('success', () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
