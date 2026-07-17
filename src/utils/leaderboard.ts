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

/**
 * Kill-switch, OFF for 1.2.0. The unsigned-archive → sign-at-export pipeline
 * drops the Game Center entitlement from the signature (verified by dumping
 * the shipped IPA: no com.apple.developer.game-center key), and GameKit calls
 * from an unentitled binary froze the game the moment the sheet was requested.
 * Re-enable only after the entitlement demonstrably survives signing.
 */
const GAMECENTER_ENABLED = false;

export type PresentResult = 'ok' | 'unsupported' | 'failed';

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
    return GAMECENTER_ENABLED && GameCenter != null;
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
    if (!GAMECENTER_ENABLED || GameCenter == null) return; // disabled / Android / web / Expo Go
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
   * Show Apple's native leaderboard UI — unconditionally.
   *
   * No auth pre-check on purpose: GKLocalPlayer.isAuthenticated stays false
   * until relaunch after a Settings sign-in, so checking it ourselves told
   * signed-in players they weren't ("giriş yapılsa bile giriş yap uyarısı").
   * The Game Center sheet renders Apple's own sign-in UI when needed; Apple's
   * view of the auth state is the only correct one.
   */
  async present(): Promise<PresentResult> {
    if (!GAMECENTER_ENABLED || GameCenter == null) return 'unsupported';
    try {
      await GameCenter.presentLeaderboard(LEADERBOARD_ID);
      return 'ok';
    } catch {
      return 'failed';
    }
  },
};
