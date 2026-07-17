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
} as const;

export interface PowerUpDef {
  color: string;
  glow: string;
  symbol: string;
  label: string;
}

/** Indexed by the numeric type tag above. */
export const POWERUP_DEFS: PowerUpDef[] = [
  { color: '#00E5FF', glow: '#00E5FF', symbol: '🛡', label: 'SHIELD' },
  { color: '#FFD740', glow: '#FFD740', symbol: '🧲', label: 'MAGNET' },
  { color: '#A66CFF', glow: '#A66CFF', symbol: '⏱', label: 'SLOW' },
  { color: '#FF3D8B', glow: '#FF3D8B', symbol: '✦', label: '2X' },
  { color: '#E8F6FF', glow: '#B8ECFF', symbol: '👻', label: 'GHOST' },
];

export const POWERUP_COUNT = POWERUP_DEFS.length;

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
} as const;
