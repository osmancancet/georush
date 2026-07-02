/**
 * Power-up upgrades — the deepest coin sink. Spend coins to make each power-up
 * stronger; the engine reads the derived PowerConfig at the start of every run.
 *
 * Level 0 of every upgrade equals the base behaviour in POWERUP_CONFIG, so an
 * un-upgraded game plays exactly as before.
 */

export type UpgradeKey = 'magnet' | 'slowmo' | 'shield' | 'luck';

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
/** Multiplier on power-up spawn gaps (smaller = more frequent). */
export function powerupGapScale(level: number): number {
  return 1 - level * 0.12;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'magnet',
    name: 'Magnet',
    icon: '🧲',
    desc: 'Longer magnet duration',
    maxLevel: 5,
    baseCost: 70,
    valueLabel: (l) => `${magnetSeconds(l).toFixed(0)}s`,
  },
  {
    key: 'slowmo',
    name: 'Slow-Mo',
    icon: '⏱',
    desc: 'Longer slow-motion',
    maxLevel: 5,
    baseCost: 70,
    valueLabel: (l) => `${slowmoSeconds(l).toFixed(1)}s`,
  },
  {
    key: 'shield',
    name: 'Shield',
    icon: '🛡',
    desc: 'Absorbs more hits',
    maxLevel: 3,
    baseCost: 110,
    valueLabel: (l) => `${shieldCharges(l)} hit${shieldCharges(l) > 1 ? 's' : ''}`,
  },
  {
    key: 'luck',
    name: 'Lucky',
    icon: '🍀',
    desc: 'Power-ups appear more often',
    maxLevel: 4,
    baseCost: 90,
    valueLabel: (l) => (l === 0 ? 'normal' : `+${Math.round((1 / powerupGapScale(l) - 1) * 100)}%`),
  },
];

export type UpgradeLevels = Record<UpgradeKey, number>;

export const DEFAULT_UPGRADES: UpgradeLevels = { magnet: 0, slowmo: 0, shield: 0, luck: 0 };

/** Coin cost for the *next* level (escalating). */
export function upgradeCost(def: UpgradeDef, level: number): number {
  return Math.round(def.baseCost * Math.pow(1.7, level));
}

export interface PowerConfig {
  magnetSeconds: number;
  slowmoSeconds: number;
  shieldCharges: number;
  powerupGapScale: number;
}

export function powerConfigFrom(levels: UpgradeLevels): PowerConfig {
  return {
    magnetSeconds: magnetSeconds(levels.magnet),
    slowmoSeconds: slowmoSeconds(levels.slowmo),
    shieldCharges: shieldCharges(levels.shield),
    powerupGapScale: powerupGapScale(levels.luck),
  };
}
