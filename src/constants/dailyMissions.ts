/**
 * Daily missions — three goals that rotate every calendar day. The set is chosen
 * deterministically from the date string (no RNG), so every session on the same
 * day sees the same three, and they refresh at local midnight.
 */

export type MissionMetric = 'runScore' | 'runLevel' | 'runCombo' | 'runCoins' | 'runsToday';

export interface MissionTemplate {
  id: string;
  title: string;
  icon: string;
  metric: MissionMetric;
  target: number;
  reward: number;
  /** 'best' = max over today's runs; 'sum' = cumulative across today's runs. */
  kind: 'best' | 'sum';
}

export const MISSION_POOL: MissionTemplate[] = [
  { id: 'score-40', title: 'Score 40 in a run', icon: '⭐', metric: 'runScore', target: 40, reward: 30, kind: 'best' },
  { id: 'score-90', title: 'Score 90 in a run', icon: '🌟', metric: 'runScore', target: 90, reward: 60, kind: 'best' },
  { id: 'level-6', title: 'Reach level 6', icon: '⬆️', metric: 'runLevel', target: 6, reward: 40, kind: 'best' },
  { id: 'level-12', title: 'Reach level 12', icon: '🔥', metric: 'runLevel', target: 12, reward: 90, kind: 'best' },
  { id: 'combo-4', title: 'Hit a ×4 combo', icon: '✨', metric: 'runCombo', target: 4, reward: 40, kind: 'best' },
  { id: 'combo-8', title: 'Hit a ×8 combo', icon: '👑', metric: 'runCombo', target: 8, reward: 80, kind: 'best' },
  { id: 'coins-15', title: 'Grab 15 coins in a run', icon: '💰', metric: 'runCoins', target: 15, reward: 40, kind: 'best' },
  { id: 'coins-30', title: 'Grab 30 coins in a run', icon: '🤑', metric: 'runCoins', target: 30, reward: 80, kind: 'best' },
  { id: 'runs-3', title: 'Play 3 runs', icon: '🔁', metric: 'runsToday', target: 3, reward: 30, kind: 'sum' },
  { id: 'runs-8', title: 'Play 8 runs', icon: '🕹️', metric: 'runsToday', target: 8, reward: 70, kind: 'sum' },
];

export const MISSION_BY_ID: Record<string, MissionTemplate> = Object.fromEntries(
  MISSION_POOL.map((m) => [m.id, m]),
);

export const DAILY_MISSION_COUNT = 3;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministically pick the day's mission ids from the date key. */
export function pickDailyMissions(dateKey: string): string[] {
  let h = hashString(dateKey);
  const available = MISSION_POOL.map((m) => m.id);
  const chosen: string[] = [];
  for (let k = 0; k < DAILY_MISSION_COUNT && available.length > 0; k += 1) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const idx = h % available.length;
    chosen.push(available.splice(idx, 1)[0]);
  }
  return chosen;
}
