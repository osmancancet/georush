/** High-level screen the app is currently showing. */
export type GameState = 'menu' | 'playing' | 'gameover' | 'shop' | 'achievements' | 'settings';

/**
 * One pooled obstacle. Lives inside a single Reanimated shared value (an array
 * of these), and is mutated on the UI thread by the game loop every frame.
 *
 * `type` is a numeric shape tag (see OBSTACLE_SHAPE) rather than a string union
 * because worklets serialize plain numbers most cheaply.
 */
export interface ObstacleData {
  /** Left edge X in screen coordinates. */
  x: number;
  /** Edge length (both shapes are rendered as size×size). */
  size: number;
  /** Shape tag: 0 = rectangle, 1 = triangle. */
  type: number;
  /** Elevation of the obstacle's bottom edge above the ground, in px. 0 = a
   *  normal ground obstacle; > 0 = a "flying" obstacle you pass under. */
  elev: number;
  /** Whether this slot is currently on-screen and collidable. */
  active: boolean;
  /** Whether this obstacle has already been counted once it fully passes. */
  scored: boolean;
  /** Tightest vertical clearance (player-bottom minus obstacle-top) seen while
   *  this obstacle overlapped the player in X. Used for near-miss detection. */
  minClearance: number;
}

/** One pooled coin collectible, mutated on the UI thread each frame. */
export interface CoinData {
  /** Centre X in screen coordinates. */
  x: number;
  /** Centre Y in screen coordinates. */
  y: number;
  /** Whether this coin is on-screen and collectible. */
  active: boolean;
}

/** One pooled power-up orb, mutated on the UI thread each frame. */
export interface PowerUpData {
  /** Centre X in screen coordinates. */
  x: number;
  /** Centre Y in screen coordinates. */
  y: number;
  /** Numeric type tag (see POWERUP). */
  type: number;
  /** Whether this orb is on-screen and collectible. */
  active: boolean;
}

/**
 * Everything a finished run contributes to persisted progress, handed to the
 * store in one go at death. The engine accumulates these on the UI thread so
 * that a run never has to touch the store (and therefore never writes to disk
 * or forces a React commit) while it is in progress.
 */
export interface RunStats {
  score: number;
  coins: number;
  maxCombo: number;
  nearMisses: number;
  powerupsUsed: number;
}

/** Geometry the game loop and renderers share for a given device. */
export interface GameLayout {
  /** Full screen width, px. */
  width: number;
  /** Full screen height, px. */
  height: number;
  /** Y of the ground line (the player's and obstacles' baseline), px. */
  groundY: number;
  /** Player left edge, px. */
  playerLeft: number;
  /** Player edge length, px. */
  playerSize: number;
}
