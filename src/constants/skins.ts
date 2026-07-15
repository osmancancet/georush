/**
 * Player skins — the cosmetic meta-progression. Buying/equipping skins is the
 * main coin sink and a big part of the "one more run to afford it" loop.
 *
 * Skins are purely cosmetic (shape + colour + trail glow) so they never affect
 * fairness: collision always uses the same square hit-box regardless of shape.
 */

/** The geometric silhouette a skin gives the player. */
export type SkinShape = 'square' | 'circle' | 'diamond' | 'triangle';

export interface Skin {
  id: string;
  name: string;
  /** Silhouette of the player body. */
  shape: SkinShape;
  /** Body colour of the player. */
  color: string;
  /** Glow / trail colour (usually the same hue). */
  glow: string;
  /** Coin cost. 0 = unlocked by default. */
  cost: number;
}

export const SKINS: Skin[] = [
  // Squares
  { id: 'green', name: 'Neon Green', shape: 'square', color: '#39FF14', glow: '#39FF14', cost: 0 },
  { id: 'cyan', name: 'Cyan Pulse', shape: 'square', color: '#00E5FF', glow: '#00E5FF', cost: 60 },
  { id: 'magenta', name: 'Magenta', shape: 'square', color: '#FF2EC4', glow: '#FF2EC4', cost: 90 },
  { id: 'gold', name: 'Gold Rush', shape: 'square', color: '#FFC400', glow: '#FFD740', cost: 140 },
  // Circles
  { id: 'orb', name: 'Neon Orb', shape: 'circle', color: '#39FF14', glow: '#7CFFB0', cost: 70 },
  { id: 'moon', name: 'Ghost Moon', shape: 'circle', color: '#FFFFFF', glow: '#B0BEC5', cost: 120 },
  { id: 'plasma', name: 'Plasma', shape: 'circle', color: '#FF2EC4', glow: '#FF8AE0', cost: 170 },
  // Diamonds
  { id: 'ice', name: 'Ice Gem', shape: 'diamond', color: '#00E5FF', glow: '#A7F3FF', cost: 150 },
  { id: 'ultra', name: 'Ultra Gem', shape: 'diamond', color: '#A66CFF', glow: '#C9A9FF', cost: 190 },
  // Triangles
  { id: 'delta', name: 'Delta', shape: 'triangle', color: '#FF7A00', glow: '#FF9E40', cost: 160 },
  { id: 'crimson', name: 'Crimson Spike', shape: 'triangle', color: '#FF1744', glow: '#FF5C77', cost: 220 },
  // More squares
  { id: 'sunset', name: 'Sunset', shape: 'square', color: '#FF7A00', glow: '#FF9E40', cost: 110 },
  { id: 'ultraviolet', name: 'Ultraviolet', shape: 'square', color: '#A66CFF', glow: '#C9A9FF', cost: 200 },
  // More circles
  { id: 'solar', name: 'Solar', shape: 'circle', color: '#FFC400', glow: '#FFD740', cost: 210 },
  { id: 'aurora', name: 'Aurora', shape: 'circle', color: '#7CFFCB', glow: '#B6FFE4', cost: 240 },
  // More diamonds
  { id: 'ruby', name: 'Ruby', shape: 'diamond', color: '#FF1744', glow: '#FF6B8A', cost: 230 },
  { id: 'emerald', name: 'Emerald', shape: 'diamond', color: '#39FFC4', glow: '#9CFFE6', cost: 260 },
  // More triangles
  { id: 'aqua', name: 'Aqua Spike', shape: 'triangle', color: '#00E5FF', glow: '#A7F3FF', cost: 250 },
  { id: 'gilded', name: 'Gilded', shape: 'triangle', color: '#FFC400', glow: '#FFE082', cost: 300 },
];

export const DEFAULT_SKIN_ID = 'green';

export function getSkin(id: string): Skin {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
