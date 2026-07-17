/**
 * Power-up upgrades — the deepest coin sink. Spend coins to make each power-up
 * stronger; the engine reads the derived PowerConfig at the start of every run.
 *
 * Level 0 of every upgrade equals the base behaviour in POWERUP_CONFIG, so an
 * un-upgraded game plays exactly as before.
 */

export type UpgradeKey = 'magnet' | 'slowmo' | 'shield' | 'luck' | 'fortune' | 'headstart' | 'double' | 'ghost';

export interface UpgradeDef {
  key: UpgradeKey;
  name: string;
  icon: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  /** Human label for the effect at a given level. */
  valueLabel: (level: number) => string;
}

// --- Effect curves (level 0 = base) -----------------------------------------
export function magnetSeconds(level: number): number {
  return 6 + level * 2;
}
export function slowmoSeconds(level: number): number {
  return 4.5 + level * 1.5;
}
export function shieldCharges(level: number): number {
  return 1 + level;
}
/** Multiplier on power-up spawn gaps (smaller = more frequent).
 *  Floored: the raw curve would reach ~0 at high levels and carpet the track
 *  with orbs, which reads as broken rather than generous. */
export function powerupGapScale(level: number): number {
  return Math.max(0.34, 1 - level * 0.11);
}
/** Coins gained per pickup (level 0 = 1, i.e. base). */
export function coinMultiplier(level: number): number {
  return 1 + level;
}
/** Shield charges granted at the start of each run (level 0 = none). */
export function startShieldCharges(level: number): number {
  return level;
}
export function doubleSeconds(level: number): number {
  return 8 + level * 2;
}
export function ghostSeconds(level: number): number {
  return 4 + level * 1.2;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'magnet',
    name: 'Magnet',
    icon: '🧲',
    desc: 'Longer magnet duration',
    maxLevel: 8,
    baseCost: 70,
    valueLabel: (l) => `${magnetSeconds(l).toFixed(0)}s`,
  },
  {
    key: 'slowmo',
    name: 'Slow-Mo',
    icon: '⏱',
    desc: 'Longer slow-motion',
    maxLevel: 7,
    baseCost: 70,
    valueLabel: (l) => `${slowmoSeconds(l).toFixed(1)}s`,
  },
  {
    key: 'shield',
    name: 'Shield',
    icon: '🛡',
    desc: 'Absorbs more hits',
    maxLevel: 5,
    baseCost: 110,
    valueLabel: (l) => `${shieldCharges(l)} hit${shieldCharges(l) > 1 ? 's' : ''}`,
  },
  {
    key: 'luck',
    name: 'Lucky',
    icon: '🍀',
    desc: 'Power-ups appear more often',
    maxLevel: 6,
    baseCost: 90,
    valueLabel: (l) => (l === 0 ? 'normal' : `+${Math.round((1 / powerupGapScale(l) - 1) * 100)}%`),
  },
  {
    key: 'fortune',
    name: 'Fortune',
    icon: '💰',
    desc: 'Each coin is worth more',
    maxLevel: 3,
    baseCost: 120,
    valueLabel: (l) => `${coinMultiplier(l)}x coins`,
  },
  {
    key: 'headstart',
    name: 'Head Start',
    icon: '🚀',
    desc: 'Begin each run with a shield',
    maxLevel: 3,
    baseCost: 150,
    valueLabel: (l) => (l === 0 ? 'none' : `${startShieldCharges(l)} shield${l > 1 ? 's' : ''}`),
  },
  {
    key: 'double',
    name: '2x Score',
    icon: '✦',
    desc: 'Longer double-score bursts',
    maxLevel: 6,
    baseCost: 100,
    valueLabel: (l) => `${doubleSeconds(l).toFixed(0)}s`,
  },
  {
    key: 'ghost',
    name: 'Ghost',
    icon: '👻',
    desc: 'Phase through obstacles for longer',
    maxLevel: 5,
    baseCost: 140,
    valueLabel: (l) => `${ghostSeconds(l).toFixed(1)}s`,
  },
];

export type UpgradeLevels = Record<UpgradeKey, number>;

export const DEFAULT_UPGRADES: UpgradeLevels = {
  magnet: 0,
  slowmo: 0,
  shield: 0,
  luck: 0,
  fortune: 0,
  headstart: 0,
  double: 0,
  ghost: 0,
};

/** Coin cost for the *next* level (escalating). */
export function upgradeCost(def: UpgradeDef, level: number): number {
  return Math.round(def.baseCost * Math.pow(1.7, level));
}

export interface PowerConfig {
  magnetSeconds: number;
  slowmoSeconds: number;
  shieldCharges: number;
  powerupGapScale: number;
  coinMultiplier: number;
  startShield: number;
  doubleSeconds: number;
  ghostSeconds: number;
}

export function powerConfigFrom(levels: UpgradeLevels): PowerConfig {
  return {
    magnetSeconds: magnetSeconds(levels.magnet),
    slowmoSeconds: slowmoSeconds(levels.slowmo),
    shieldCharges: shieldCharges(levels.shield),
    powerupGapScale: powerupGapScale(levels.luck),
    coinMultiplier: coinMultiplier(levels.fortune),
    startShield: startShieldCharges(levels.headstart),
    doubleSeconds: doubleSeconds(levels.double),
    ghostSeconds: ghostSeconds(levels.ghost),
  };
}
