/**
 * Player skins — the cosmetic meta-progression. Buying/equipping skins is the
 * main coin sink and a big part of the "one more run to afford it" loop.
 *
 * Skins are purely cosmetic (colour + trail glow) so they never affect fairness.
 */

export interface Skin {
  id: string;
  name: string;
  /** Body colour of the player square. */
  color: string;
  /** Glow / trail colour (usually the same hue). */
  glow: string;
  /** Coin cost. 0 = unlocked by default. */
  cost: number;
}

export const SKINS: Skin[] = [
  { id: 'green', name: 'Neon Green', color: '#39FF14', glow: '#39FF14', cost: 0 },
  { id: 'cyan', name: 'Cyan Pulse', color: '#00E5FF', glow: '#00E5FF', cost: 60 },
  { id: 'magenta', name: 'Magenta', color: '#FF2EC4', glow: '#FF2EC4', cost: 90 },
  { id: 'gold', name: 'Gold Rush', color: '#FFC400', glow: '#FFD740', cost: 140 },
  { id: 'white', name: 'Ghost', color: '#FFFFFF', glow: '#B0BEC5', cost: 120 },
  { id: 'orange', name: 'Sunset', color: '#FF7A00', glow: '#FF9E40', cost: 110 },
  { id: 'violet', name: 'Ultra', color: '#A66CFF', glow: '#C9A9FF', cost: 180 },
  { id: 'crimson', name: 'Crimson', color: '#FF1744', glow: '#FF5C77', cost: 220 },
];

export const DEFAULT_SKIN_ID = 'green';

export function getSkin(id: string): Skin {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
