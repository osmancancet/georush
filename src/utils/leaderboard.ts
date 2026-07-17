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

let authenticated = false;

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
      authenticated = await GameCenter.authenticate();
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

  /** Show Apple's native leaderboard UI. Returns false if it couldn't open. */
  async present(): Promise<boolean> {
    if (GameCenter == null) return false;
    try {
      if (!authenticated) authenticated = await GameCenter.authenticate();
      if (!authenticated) return false;
      return await GameCenter.presentLeaderboard(LEADERBOARD_ID);
    } catch {
      return false;
    }
  },
};
