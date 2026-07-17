/**
 * World themes — the playfield cycles through a palette "zone" every few levels,
 * so deep runs keep looking fresh (a reason to push further). Obstacles stay the
 * danger-red from the design system for readability; the *world* mood changes.
 */

export interface WorldTheme {
  name: string;
  background: string;
  ground: string;
  floor: string;
  /** Bright accent used for the zone banner + entry flash. */
  accent: string;
}

export const THEMES: WorldTheme[] = [
  { name: 'NEON', background: '#121212', ground: '#2E2E2E', floor: '#0C0C0C', accent: '#39FF14' },
  { name: 'OCEAN', background: '#0A1622', ground: '#1B3A4B', floor: '#06121C', accent: '#00E5FF' },
  { name: 'SUNSET', background: '#1A0F08', ground: '#3A2412', floor: '#120A04', accent: '#FF9E40' },
  { name: 'VOID', background: '#0E0A1A', ground: '#281E40', floor: '#080510', accent: '#C9A9FF' },
  { name: 'TOXIC', background: '#0A1408', ground: '#22360F', floor: '#060E04', accent: '#9CFF2E' },
  { name: 'EMBER', background: '#1A0808', ground: '#3A1212', floor: '#120404', accent: '#FF6B6B' },
  { name: 'AURORA', background: '#08160F', ground: '#164028', floor: '#04100A', accent: '#7CFFCB' },
  { name: 'ARCTIC', background: '#0A1420', ground: '#1B3550', floor: '#060E18', accent: '#A7F3FF' },
  { name: 'GALAXY', background: '#100A1E', ground: '#2A1A48', floor: '#0A0614', accent: '#FF2EC4' },
  { name: 'GOLD', background: '#16110A', ground: '#3A2E12', floor: '#100C04', accent: '#FFC400' },
  { name: 'MINT', background: '#08140F', ground: '#14382A', floor: '#040E0A', accent: '#39FFC4' },
  { name: 'DUSK', background: '#140A16', ground: '#341E40', floor: '#0E060E', accent: '#C77DFF' },
];

/** Levels per theme zone. */
export const THEME_ZONE_SIZE = 4;

/** How many themes exist. A plain number so the worklet below captures it
 *  instead of serialising the whole THEMES table into every worklet closure. */
export const THEME_COUNT = THEMES.length;

/** Theme index for a given level (cycles through THEMES).
 *  Runs on the UI thread too — the zone watcher reads it from a shared value. */
export function themeForLevel(level: number): number {
  'worklet';
  return Math.floor((level - 1) / THEME_ZONE_SIZE) % THEME_COUNT;
}
