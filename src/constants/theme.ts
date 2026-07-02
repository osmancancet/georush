/**
 * GeoRush design system.
 *
 * Aesthetic: ultra-minimalist, geometric. Deep dark canvas with a few bright
 * neon accents. No textures, no gradients — just bold shapes and whitespace.
 */

export const COLORS = {
  /** Deep dark canvas. */
  background: '#121212',
  /** Slightly raised surface for cards / banners. */
  surface: '#1C1C1E',
  /** Neon green — the player. */
  player: '#39FF14',
  /** Neon red — the obstacles. */
  obstacle: '#FF1744',
  /** Muted line for the ground. */
  ground: '#2E2E2E',
  /** Primary text. */
  text: '#FFFFFF',
  /** Secondary / supporting text. */
  textMuted: '#7A7A7E',
  /** Primary accent (matches the player). */
  accent: '#39FF14',
} as const;

export const TYPO = {
  /** Huge score / title weight. */
  hero: 88,
  title: 52,
  score: 64,
  heading: 28,
  body: 16,
  label: 14,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
  xxl: 64,
} as const;

export type Colors = typeof COLORS;
