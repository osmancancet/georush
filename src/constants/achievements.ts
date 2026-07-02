/**
 * Achievements — persistent, one-time milestone goals that each pay out coins
 * when claimed. They give long-term targets to chase ("just unlock one more").
 *
 * Each achievement reads a single lifetime stat and compares it to a target.
 */

export interface AchievementStats {
  runsPlayed: number;
  highScore: number;
  bestLevel: number;
  bestCombo: number;
  /** Coins ever collected (gameplay + daily), never reduced by spending. */
  lifetimeCoins: number;
  powerupsUsed: number;
  totalNearMisses: number;
  skinsOwned: number;
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
  metric: keyof AchievementStats;
  target: number;
  reward: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-run', title: 'First Steps', desc: 'Play your first run', icon: '🎮', metric: 'runsPlayed', target: 1, reward: 20 },
  { id: 'ten-runs', title: 'Regular', desc: 'Play 10 runs', icon: '🔁', metric: 'runsPlayed', target: 10, reward: 50 },
  { id: 'fifty-runs', title: 'Addicted', desc: 'Play 50 runs', icon: '🕹️', metric: 'runsPlayed', target: 50, reward: 150 },
  { id: 'score-50', title: 'Half Century', desc: 'Score 50 in a run', icon: '⭐', metric: 'highScore', target: 50, reward: 40 },
  { id: 'score-150', title: 'Centurion', desc: 'Score 150 in a run', icon: '🌟', metric: 'highScore', target: 150, reward: 120 },
  { id: 'level-10', title: 'Double Digits', desc: 'Reach level 10', icon: '⬆️', metric: 'bestLevel', target: 10, reward: 60 },
  { id: 'level-20', title: 'Untouchable', desc: 'Reach level 20', icon: '🔥', metric: 'bestLevel', target: 20, reward: 200 },
  { id: 'combo-5', title: 'Combo Starter', desc: 'Hit a ×5 combo', icon: '✨', metric: 'bestCombo', target: 5, reward: 50 },
  { id: 'combo-15', title: 'Combo King', desc: 'Hit a ×15 combo', icon: '👑', metric: 'bestCombo', target: 15, reward: 180 },
  { id: 'coins-300', title: 'Coin Hoarder', desc: 'Collect 300 coins total', icon: '💰', metric: 'lifetimeCoins', target: 300, reward: 60 },
  { id: 'coins-1500', title: 'Tycoon', desc: 'Collect 1500 coins total', icon: '🤑', metric: 'lifetimeCoins', target: 1500, reward: 250 },
  { id: 'powerups-10', title: 'Power Player', desc: 'Use 10 power-ups', icon: '⚡', metric: 'powerupsUsed', target: 10, reward: 70 },
  { id: 'nearmiss-25', title: 'Daredevil', desc: 'Pull off 25 near-misses', icon: '😎', metric: 'totalNearMisses', target: 25, reward: 80 },
  { id: 'skins-3', title: 'Fashionista', desc: 'Own 3 skins', icon: '🎨', metric: 'skinsOwned', target: 3, reward: 100 },
];

export function achievementValue(a: Achievement, stats: AchievementStats): number {
  return stats[a.metric];
}

export function isComplete(a: Achievement, stats: AchievementStats): boolean {
  return achievementValue(a, stats) >= a.target;
}

export function progress(a: Achievement, stats: AchievementStats): number {
  return Math.min(achievementValue(a, stats) / a.target, 1);
}

/** IDs of achievements completed but not yet claimed. */
export function claimableIds(stats: AchievementStats, claimed: string[]): string[] {
  return ACHIEVEMENTS.filter((a) => isComplete(a, stats) && !claimed.includes(a.id)).map((a) => a.id);
}
