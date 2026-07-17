import { requireOptionalNativeModule } from 'expo-modules-core';

export interface GameCenterNativeModule {
  isAuthenticated(): Promise<boolean>;
  /** Resolves false (never rejects) when the player declines sign-in. */
  authenticate(): Promise<boolean>;
  submitScore(score: number, leaderboardID: string): Promise<boolean>;
  presentLeaderboard(leaderboardID: string): Promise<boolean>;
}

/**
 * The native module, or `null` where it isn't linked — Android, web, Expo Go.
 * `requireOptionalNativeModule` is deliberate: `requireNativeModule` throws, and
 * a leaderboard must never be able to take the game down.
 */
export default requireOptionalNativeModule<GameCenterNativeModule>('GeoRushGameCenter');
