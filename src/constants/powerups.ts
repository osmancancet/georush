/**
 * Power-ups — rare collectible orbs that grant a temporary edge. They add the
 * "ooh, a power-up!" spike and another reason to chase a longer run.
 *
 * `type` is stored as a numeric index on pooled orbs (cheapest for worklets);
 * POWERUP_DEFS maps each index to its presentation.
 */

export const POWERUP = {
  SHIELD: 0,
  MAGNET: 1,
  SLOWMO: 2,
  DOUBLE: 3,
  GHOST: 4,
  /** Harmful block starts here — everything from TRAP onward is a "do NOT
   *  grab" orb. The spawner rolls harmful separately and picks the good types
   *  uniformly from the indices before TRAP. */
  TRAP: 5,
  /** Speeds the world up for a few seconds. */
  RUSH: 6,
} as const;

export interface PowerUpDef {
  color: string;
  glow: string;
  symbol: string;
  label: string;
  /** Core dot colour. Good orbs have a bright core; the trap's is near-black —
   *  the "hollow centre" is what reads as *bad* at 820px/s, where hue alone
   *  (red trap vs pink 2X) would not. */
  inner: string;
}

/** Indexed by the numeric type tag above. */
export const POWERUP_DEFS: PowerUpDef[] = [
  { color: '#00E5FF', glow: '#00E5FF', symbol: '🛡', label: 'SHIELD', inner: 'rgba(255,255,255,0.92)' },
  { color: '#FFD740', glow: '#FFD740', symbol: '🧲', label: 'MAGNET', inner: 'rgba(255,255,255,0.92)' },
  { color: '#A66CFF', glow: '#A66CFF', symbol: '⏱', label: 'SLOW', inner: 'rgba(255,255,255,0.92)' },
  { color: '#FF3D8B', glow: '#FF3D8B', symbol: '✦', label: '2X', inner: 'rgba(255,255,255,0.92)' },
  { color: '#E8F6FF', glow: '#B8ECFF', symbol: '👻', label: 'GHOST', inner: 'rgba(255,255,255,0.92)' },
  { color: '#FF1744', glow: '#FF1744', symbol: '✖', label: 'TRAP', inner: '#12000A' },
  { color: '#FF9100', glow: '#FF9100', symbol: '⏩', label: 'RUSH', inner: '#12000A' },
];

export const POWERUP_COUNT = POWERUP_DEFS.length;
/** How many of the leading indices are beneficial (everything before TRAP). */
export const GOOD_POWERUP_COUNT = POWERUP.TRAP;

export const POWERUP_CONFIG = {
  RADIUS: 21,
  POOL_SIZE: 3,
  /** Power-ups are rare — large pixel gaps between spawns. */
  MIN_GAP: 1500,
  MAX_GAP: 2800,
  INITIAL_GAP: 1150,
  /** Float height range above the ground, in px. */
  HEIGHT_MIN: 70,
  HEIGHT_MAX: 150,
  /** Extra collection radius, in px. */
  PICKUP_PADDING: 16,

  /** Magnet: pulls coins within range toward the player. */
  MAGNET_SECONDS: 6,
  MAGNET_RANGE: 250,
  MAGNET_PULL: 0.18,

  /** Slow-mo: scales world movement (lower = slower). */
  SLOWMO_SECONDS: 4.5,
  SLOWMO_FACTOR: 0.55,

  /** 2x Score: doubles score gain while active. */
  DOUBLE_SECONDS: 8,
  DOUBLE_FACTOR: 2,

  /** Ghost: phase straight through obstacles. Short — it removes all risk. */
  GHOST_SECONDS: 4,

  /** Harmful orbs (TRAP + RUSH, split 50/50): appear from this level, chance
   *  ramping to the cap. Rage elements that also break maxed players'
   *  invulnerability chains with a single greedy grab. */
  TRAP_START_LEVEL: 12,
  TRAP_CHANCE_BASE: 0.1,
  TRAP_CHANCE_PER_LEVEL: 0.004,
  TRAP_CHANCE_MAX: 0.3,
  /** Trap: clears every active power-up and steals this many coins. */
  TRAP_COIN_PENALTY: 15,

  /** Rush: the world runs this much faster for RUSH_SECONDS. 1.3 keeps flying
   *  obstacles marginally fair (air distance grows with speed, so bigger
   *  factors would let a jump overshoot the flying lead gap). */
  RUSH_SECONDS: 4,
  RUSH_FACTOR: 1.3,
} as const;
