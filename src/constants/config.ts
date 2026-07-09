/**
 * Central tuning for the GeoRush game loop.
 *
 * Every value here is expressed in **screen pixels** and **seconds** so the
 * physics integrate cleanly with delta-time. Tweak these to change game feel —
 * nothing else in the codebase hard-codes gameplay numbers.
 */

export const GAME_CONFIG = {
  // ---- Player ---------------------------------------------------------------
  /** Side length of the square player, in px. */
  PLAYER_SIZE: 44,
  /** Distance of the player's left edge from the screen's left edge, in px. */
  PLAYER_LEFT: 56,
  /** Downward gravity acceleration, px/s². */
  GRAVITY: 3400,
  /** Instant upward velocity applied on a tap, px/s (negative = up). */
  JUMP_VELOCITY: -1180,

  // ---- World ----------------------------------------------------------------
  /** Height of the ground line measured from the bottom of the screen, in px. */
  GROUND_OFFSET: 168,

  // ---- Obstacles ------------------------------------------------------------
  /** Smallest obstacle edge length, in px. */
  OBSTACLE_MIN_SIZE: 28,
  /** Largest obstacle edge length, in px. */
  OBSTACLE_MAX_SIZE: 56,
  /** Number of recyclable obstacle slots kept alive (object pool). */
  OBSTACLE_POOL_SIZE: 8,
  /** Minimum horizontal gap between two consecutive spawns at level 1, in px. */
  SPAWN_MIN_GAP: 380,
  /** Maximum horizontal gap between two consecutive spawns at level 1, in px. */
  SPAWN_MAX_GAP: 650,
  /** Distance the world scrolls before the very first obstacle appears, in px. */
  SPAWN_INITIAL_GAP: 720,

  // ---- Difficulty / speed ---------------------------------------------------
  /** Starting scroll speed, px/s. (Eased so the first seconds aren't brutal.) */
  BASE_SPEED: 240,
  /** Extra scroll speed added per point of score, px/s. */
  SPEED_PER_SCORE: 2.9,
  /** Hard cap on scroll speed so the game stays (barely) playable, px/s. */
  MAX_SPEED: 820,

  // ---- Jump / aerial obstacles ----------------------------------------------
  /** How many times the player may jump before landing (2 = double jump). */
  MAX_JUMPS: 2,
  /** Chance the next obstacle spawns elevated ("flying") instead of on the ground. */
  FLYING_CHANCE: 0.28,
  /** Bottom elevation of a flying obstacle above the ground, in px. High enough
   *  that a grounded player passes safely under it — jumping into it is the risk. */
  FLYING_ELEV: 62,
  /** Minimum lead gap before a flying obstacle, in px. Kept above a full jump's
   *  air-distance at MAX_SPEED so a correctly-played single jump always lands
   *  before reaching it (keeps aerial obstacles fair). */
  FLYING_LEAD_GAP: 650,
  /** Random extra lead added on top of FLYING_LEAD_GAP, in px. */
  FLYING_LEAD_SPREAD: 160,

  // ---- Levels / progression -------------------------------------------------
  /** Points of score required to advance one level. */
  SCORE_PER_LEVEL: 12,
  /** Pixels shaved off the spawn gaps for each level gained (closer = harder). */
  GAP_TIGHTEN_PER_LEVEL: 14,
  /** Spawn gaps never get tighter than this, in px (keeps the game fair). */
  MIN_GAP_FLOOR: 250,
  /** Minimum spread kept between the min and max spawn gap, in px. */
  GAP_SPREAD: 150,
  /** Extra px added to the largest obstacle per level (taller = harder). */
  SIZE_GROWTH_PER_LEVEL: 2.5,
  /** Absolute ceiling on obstacle size so a jump can always clear it, in px. */
  OBSTACLE_SIZE_CEILING: 82,
  /** Highest level the difficulty curve keeps ramping to. */
  MAX_LEVEL: 50,

  // ---- Scoring --------------------------------------------------------------
  /** Points accrued per second of survival. */
  SCORE_PER_SECOND: 7,

  // ---- Coins ----------------------------------------------------------------
  /** Recyclable coin slots in the pool. */
  COIN_POOL_SIZE: 12,
  /** Coin radius, in px. */
  COIN_RADIUS: 13,
  /** Coins per spawned cluster. */
  COIN_CLUSTER_SIZE: 3,
  /** Horizontal spacing between coins in a cluster, in px. */
  COIN_SPACING: 46,
  /** Min/max horizontal distance between coin clusters, in px. */
  COIN_MIN_GAP: 360,
  COIN_MAX_GAP: 720,
  /** How far above the ground a coin row can float (random within), in px. */
  COIN_LOW_HEIGHT: 46,
  COIN_HIGH_HEIGHT: 150,
  /** Extra collection radius so coins feel magnetic/forgiving, in px. */
  COIN_PICKUP_PADDING: 10,

  // ---- Collision ------------------------------------------------------------
  /** Forgiveness inset applied to both hit-boxes, in px (feels fairer). */
  COLLISION_PADDING: 6,
} as const;

/** Combo / near-miss economy — reward tight jumps over obstacles. */
export const COMBO_CONFIG = {
  /** A pass counts as a near-miss when the player clears the obstacle top by
   *  0..this many px (tighter = more skilful). */
  NEAR_MISS_BAND: 30,
  /** Seconds a combo stays alive without a new near-miss before it resets. */
  WINDOW: 3.5,
  /** Bonus coins for a near-miss = min(combo, this). */
  COIN_CAP: 8,
} as const;

/** Daily-reward economy. */
export const DAILY_REWARD = {
  /** Base coins for a daily claim. */
  BASE: 25,
  /** Extra coins per consecutive day of streak. */
  PER_STREAK_DAY: 10,
  /** Streak bonus is capped this many days in. */
  MAX_STREAK_BONUS_DAYS: 7,
} as const;

/** Current level (1-based) for a given score. */
export function levelForScore(score: number): number {
  const level = Math.floor(score / GAME_CONFIG.SCORE_PER_LEVEL) + 1;
  return level > GAME_CONFIG.MAX_LEVEL ? GAME_CONFIG.MAX_LEVEL : level;
}

/** Numeric tag stored on a pooled obstacle to pick its shape. */
export const OBSTACLE_SHAPE = {
  RECTANGLE: 0,
  TRIANGLE: 1,
} as const;

/** Max physics delta-time per frame, in seconds (guards against hitches). */
export const MAX_FRAME_DT = 0.05;

/** Push the live score into the store every N frames (~10 Hz at 60 fps). */
export const SCORE_SYNC_INTERVAL = 6;
