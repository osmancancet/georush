import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { GameState } from '../game/types';
import { levelForScore, DAILY_REWARD } from '../constants/config';
import { SKINS, DEFAULT_SKIN_ID, getSkin } from '../constants/skins';
import { ACHIEVEMENTS, isComplete, type AchievementStats } from '../constants/achievements';
import {
  UPGRADE_DEFS,
  DEFAULT_UPGRADES,
  upgradeCost,
  type UpgradeKey,
  type UpgradeLevels,
} from '../constants/upgrades';
import { pickDailyMissions, MISSION_BY_ID } from '../constants/dailyMissions';
import { todayKey, yesterdayKey } from '../utils/date';

interface GameStore {
  // ---- Session (not persisted) --------------------------------------------
  gameState: GameState;
  score: number;
  level: number;
  /** Coins collected in the current/just-finished run. */
  runCoins: number;
  /** Highest combo reached in the current/just-finished run. */
  runMaxCombo: number;
  hasHydrated: boolean;
  /** Whether sound effects are muted (persisted). */
  muted: boolean;

  // ---- Persisted meta-progression -----------------------------------------
  highScore: number;
  bestLevel: number;
  bestCombo: number;
  runsPlayed: number;
  totalCoins: number;
  /** Lifetime coins collected (never reduced by spending) — for achievements. */
  lifetimeCoins: number;
  powerupsUsed: number;
  totalNearMisses: number;
  claimedAchievements: string[];
  unlockedSkins: string[];
  selectedSkinId: string;
  upgrades: UpgradeLevels;
  lastDailyClaim: string | null;
  dailyStreak: number;
  // ---- Daily missions (rotate each calendar day) --------------------------
  dailyDate: string | null;
  dailyMissionIds: string[];
  dailyProgress: Record<string, number>;
  dailyClaimedMissions: string[];

  // ---- Run lifecycle ------------------------------------------------------
  startGame: () => void;
  gameOver: (finalScore: number, coins: number) => void;
  goToMenu: () => void;
  setScore: (score: number) => void;
  setRunCoins: (coins: number) => void;
  /** Report the current combo; updates run-max and persisted best. */
  setRunCombo: (combo: number) => void;

  /** Count a power-up pickup (lifetime stat). */
  incPowerupsUsed: () => void;
  /** Count a near-miss (lifetime stat). */
  incNearMisses: () => void;

  // ---- Shop ---------------------------------------------------------------
  openShop: () => void;
  buySkin: (id: string) => boolean;
  selectSkin: (id: string) => void;
  /** Buy the next level of a power-up upgrade; returns true on success. */
  upgradePowerUp: (key: UpgradeKey) => boolean;

  // ---- Achievements -------------------------------------------------------
  openAchievements: () => void;
  /** Claim a completed achievement; returns the coin reward (0 if ineligible). */
  claimAchievement: (id: string) => number;

  // ---- Daily reward -------------------------------------------------------
  canClaimDaily: () => boolean;
  /** Claim today's reward; returns coins granted (0 if already claimed). */
  claimDaily: () => number;

  // ---- Daily missions -----------------------------------------------------
  /** Regenerate today's missions if the calendar day has rolled over. */
  ensureDailyMissions: () => void;
  /** Fold a finished run into today's mission progress. */
  recordRun: (finalScore: number, coins: number) => void;
  /** Claim a completed daily mission; returns the coin reward (0 if ineligible). */
  claimMission: (id: string) => number;

  setHasHydrated: (value: boolean) => void;
  /** Toggle sound effects on/off. */
  toggleMute: () => void;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      gameState: 'menu',
      score: 0,
      level: 1,
      runCoins: 0,
      runMaxCombo: 0,
      hasHydrated: false,
      muted: false,

      highScore: 0,
      bestLevel: 1,
      bestCombo: 0,
      runsPlayed: 0,
      totalCoins: 0,
      lifetimeCoins: 0,
      powerupsUsed: 0,
      totalNearMisses: 0,
      claimedAchievements: [],
      unlockedSkins: [DEFAULT_SKIN_ID],
      selectedSkinId: DEFAULT_SKIN_ID,
      upgrades: { ...DEFAULT_UPGRADES },
      lastDailyClaim: null,
      dailyStreak: 0,
      dailyDate: null,
      dailyMissionIds: [],
      dailyProgress: {},
      dailyClaimedMissions: [],

      startGame: () => set({ gameState: 'playing', score: 0, level: 1, runCoins: 0, runMaxCombo: 0 }),

      gameOver: (finalScore, coins) =>
        set((s) => ({
          gameState: 'gameover',
          score: finalScore,
          level: levelForScore(finalScore),
          runCoins: coins,
          highScore: Math.max(finalScore, s.highScore),
          bestLevel: Math.max(levelForScore(finalScore), s.bestLevel),
          runsPlayed: s.runsPlayed + 1,
          totalCoins: s.totalCoins + coins,
          lifetimeCoins: s.lifetimeCoins + coins,
        })),

      goToMenu: () => set({ gameState: 'menu', score: 0, level: 1 }),

      setScore: (score) => set({ score, level: levelForScore(score) }),

      setRunCoins: (coins) => set({ runCoins: coins }),

      setRunCombo: (combo) =>
        set((s) => ({
          runMaxCombo: Math.max(combo, s.runMaxCombo),
          bestCombo: Math.max(combo, s.bestCombo),
        })),

      incPowerupsUsed: () => set((s) => ({ powerupsUsed: s.powerupsUsed + 1 })),

      incNearMisses: () => set((s) => ({ totalNearMisses: s.totalNearMisses + 1 })),

      openShop: () => set({ gameState: 'shop' }),

      buySkin: (id) => {
        const { totalCoins, unlockedSkins } = get();
        const skin = getSkin(id);
        if (unlockedSkins.includes(id) || totalCoins < skin.cost) return false;
        set({
          totalCoins: totalCoins - skin.cost,
          unlockedSkins: [...unlockedSkins, id],
          selectedSkinId: id,
        });
        return true;
      },

      selectSkin: (id) => {
        if (get().unlockedSkins.includes(id)) set({ selectedSkinId: id });
      },

      upgradePowerUp: (key) => {
        const def = UPGRADE_DEFS.find((d) => d.key === key);
        if (!def) return false;
        const s = get();
        const level = s.upgrades[key];
        if (level >= def.maxLevel) return false;
        const cost = upgradeCost(def, level);
        if (s.totalCoins < cost) return false;
        set({
          totalCoins: s.totalCoins - cost,
          upgrades: { ...s.upgrades, [key]: level + 1 },
        });
        return true;
      },

      openAchievements: () => set({ gameState: 'achievements' }),

      claimAchievement: (id) => {
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (!ach) return 0;
        const s = get();
        const stats: AchievementStats = {
          runsPlayed: s.runsPlayed,
          highScore: s.highScore,
          bestLevel: s.bestLevel,
          bestCombo: s.bestCombo,
          lifetimeCoins: s.lifetimeCoins,
          powerupsUsed: s.powerupsUsed,
          totalNearMisses: s.totalNearMisses,
          skinsOwned: s.unlockedSkins.length,
        };
        if (s.claimedAchievements.includes(id) || !isComplete(ach, stats)) return 0;
        set({
          totalCoins: s.totalCoins + ach.reward,
          claimedAchievements: [...s.claimedAchievements, id],
        });
        return ach.reward;
      },

      canClaimDaily: () => get().lastDailyClaim !== todayKey(),

      claimDaily: () => {
        const { lastDailyClaim, dailyStreak, totalCoins } = get();
        const today = todayKey();
        if (lastDailyClaim === today) return 0;
        const streak = lastDailyClaim === yesterdayKey() ? dailyStreak + 1 : 1;
        const bonusDays = Math.min(streak - 1, DAILY_REWARD.MAX_STREAK_BONUS_DAYS);
        const reward = DAILY_REWARD.BASE + bonusDays * DAILY_REWARD.PER_STREAK_DAY;
        set((s) => ({
          totalCoins: totalCoins + reward,
          lifetimeCoins: s.lifetimeCoins + reward,
          lastDailyClaim: today,
          dailyStreak: streak,
        }));
        return reward;
      },

      ensureDailyMissions: () => {
        const today = todayKey();
        if (get().dailyDate === today) return;
        set({
          dailyDate: today,
          dailyMissionIds: pickDailyMissions(today),
          dailyProgress: {},
          dailyClaimedMissions: [],
        });
      },

      recordRun: (finalScore, coins) => {
        get().ensureDailyMissions();
        const s = get();
        const runValues = {
          runScore: finalScore,
          runLevel: levelForScore(finalScore),
          runCombo: s.runMaxCombo,
          runCoins: coins,
          runsToday: 1,
        } as const;
        const progress = { ...s.dailyProgress };
        for (const id of s.dailyMissionIds) {
          const t = MISSION_BY_ID[id];
          if (!t) continue;
          const v = runValues[t.metric];
          progress[id] = t.kind === 'best' ? Math.max(progress[id] ?? 0, v) : (progress[id] ?? 0) + v;
        }
        set({ dailyProgress: progress });
      },

      claimMission: (id) => {
        const s = get();
        const t = MISSION_BY_ID[id];
        if (!t || !s.dailyMissionIds.includes(id) || s.dailyClaimedMissions.includes(id)) return 0;
        if ((s.dailyProgress[id] ?? 0) < t.target) return 0;
        set({
          totalCoins: s.totalCoins + t.reward,
          lifetimeCoins: s.lifetimeCoins + t.reward,
          dailyClaimedMissions: [...s.dailyClaimedMissions, id],
        });
        return t.reward;
      },

      setHasHydrated: (value) => set({ hasHydrated: value }),

      toggleMute: () => set((s) => ({ muted: !s.muted })),
    }),
    {
      name: 'georush-store',
      storage: createJSONStorage(() => AsyncStorage),
      // Everything that should survive across launches (never the live session).
      partialize: (s) => ({
        highScore: s.highScore,
        bestLevel: s.bestLevel,
        bestCombo: s.bestCombo,
        runsPlayed: s.runsPlayed,
        totalCoins: s.totalCoins,
        lifetimeCoins: s.lifetimeCoins,
        powerupsUsed: s.powerupsUsed,
        totalNearMisses: s.totalNearMisses,
        claimedAchievements: s.claimedAchievements,
        unlockedSkins: s.unlockedSkins,
        selectedSkinId: s.selectedSkinId,
        upgrades: s.upgrades,
        lastDailyClaim: s.lastDailyClaim,
        dailyStreak: s.dailyStreak,
        dailyDate: s.dailyDate,
        dailyMissionIds: s.dailyMissionIds,
        dailyProgress: s.dailyProgress,
        dailyClaimedMissions: s.dailyClaimedMissions,
        muted: s.muted,
      }),
      onRehydrateStorage: () => (state) => {
        // Heal against bad/partial persisted data so defaults always exist.
        if (state) {
          if (!state.unlockedSkins?.length) state.unlockedSkins = [DEFAULT_SKIN_ID];
          if (!SKINS.some((sk) => sk.id === state.selectedSkinId)) {
            state.selectedSkinId = DEFAULT_SKIN_ID;
          }
          state.upgrades = { ...DEFAULT_UPGRADES, ...(state.upgrades ?? {}) };
        }
        state?.setHasHydrated(true);
      },
    },
  ),
);
