import * as Haptics from 'expo-haptics';

/**
 * Thin, crash-proof wrapper around expo-haptics. Every call is fire-and-forget
 * and swallows errors so unsupported platforms (web / some emulators) are no-ops.
 */
function safe(run: () => Promise<unknown>): void {
  try {
    run().catch(() => {});
  } catch {
    // ignore
  }
}

export const haptics = {
  light: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  heavy: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
