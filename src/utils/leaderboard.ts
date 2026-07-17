/**
 * Game Center leaderboard — a crash-proof, fire-and-forget wrapper.
 *
 * Rules this file exists to enforce:
 *  - The game NEVER waits on, or fails because of, the leaderboard. Every entry
 *    point swallows errors and the game plays identically with no network, on
 *    Android, or for a player who declines Game Center.
 *  - Nothing here runs during a run. Submission happens at game over only.
 *
 * Offline story (free, thanks to Apple): the leaderboard is configured as
 * "Best Score", so submitting is idempotent. Re-submitting the persisted
 * highScore once after a later successful sign-in self-heals every run that was
 * played while signed out — no queue, no retry logic, no stored outbox.
 */
import GameCenter from '../../modules/georush-game-center';

/** Must match the leaderboard ID created in App Store Connect. Permanent —
 *  Apple does not allow editing it after creation. */
export const LEADERBOARD_ID = 'georush.highscore';

/** Apple only ever runs `authenticateHandler` once per launch. If the player is
 *  signed out (or dismissed the prompt), calling authenticate() again does NOT
 *  re-prompt and the promise simply never settles — which is exactly how the
 *  leaderboard button ended up looking dead. Bound so a caller always gets an
 *  answer it can show the player. */
const AUTH_TIMEOUT_MS = 4000;

export type PresentResult = 'ok' | 'unsupported' | 'not-signed-in' | 'failed';

let authenticated = false;

function withTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), AUTH_TIMEOUT_MS)),
  ]);
}

export const leaderboard = {
  /** Whether this platform has Game Center at all — false on Android/web/Expo
   *  Go. Use this to decide whether to render leaderboard UI; it doesn't depend
   *  on the player having signed in. */
  get supported(): boolean {
    return GameCenter != null;
  },

  /** True only when scores can actually be submitted right now. */
  get available(): boolean {
    return GameCenter != null && authenticated;
  },

  /**
   * Sign in silently at app start. Safe to call when unavailable; resolves
   * false rather than throwing if the player declines.
   */
  async init(): Promise<void> {
    if (GameCenter == null) return; // Android / web / Expo Go
    try {
      authenticated = await withTimeout(GameCenter.authenticate(), false);
    } catch {
      authenticated = false;
    }
  },

  /** Fire-and-forget. Never awaited by the game. */
  submit(score: number): void {
    if (!this.available || score <= 0) return;
    GameCenter?.submitScore(score, LEADERBOARD_ID).catch(() => {
      // Offline or declined mid-session — the next successful submit of the
      // persisted highScore will carry this score anyway (Best Score wins).
    });
  },

  /**
   * Show Apple's native leaderboard UI.
   *
   * Returns *why* it failed rather than a bare false: a button that silently
   * does nothing reads as broken, and "you're not signed in to Game Center" is
   * something only the player can fix.
   */
  async present(): Promise<PresentResult> {
    if (GameCenter == null) return 'unsupported';
    try {
      if (!authenticated) {
        // Re-check rather than re-authenticate: the player may have signed in
        // via Settings since launch, in which case this flips to true for free.
        authenticated = await withTimeout(GameCenter.isAuthenticated(), false);
      }
      if (!authenticated) return 'not-signed-in';
      await GameCenter.presentLeaderboard(LEADERBOARD_ID);
      return 'ok';
    } catch {
      return 'failed';
    }
  },
};
