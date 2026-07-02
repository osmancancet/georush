import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, SPACING, TYPO } from '../constants/theme';
import {
  ACHIEVEMENTS,
  achievementValue,
  isComplete,
  progress,
  type Achievement,
  type AchievementStats,
} from '../constants/achievements';
import { MISSION_BY_ID } from '../constants/dailyMissions';
import { useGameStore } from '../store/gameStore';
import { haptics } from '../utils/haptics';

const COIN_GOLD = '#FFD740';

function DailyMissionCard({ id }: { id: string }): React.ReactElement | null {
  const mission = MISSION_BY_ID[id];
  const value = useGameStore((s) => s.dailyProgress[id] ?? 0);
  const claimed = useGameStore((s) => s.dailyClaimedMissions.includes(id));
  const claimMission = useGameStore((s) => s.claimMission);
  if (!mission) return null;

  const done = value >= mission.target;
  const shown = Math.min(value, mission.target);
  const claimable = done && !claimed;

  const onClaim = () => {
    if (claimMission(id) > 0) haptics.success();
  };

  return (
    <View style={[styles.card, claimable && styles.cardClaimable, claimed && styles.cardClaimed]}>
      <Text style={styles.icon}>{mission.icon}</Text>
      <View style={styles.info}>
        <Text style={styles.title}>{mission.title}</Text>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${Math.min(value / mission.target, 1) * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>{`${shown} / ${mission.target}`}</Text>
      </View>
      <View style={styles.right}>
        {claimed ? (
          <Text style={styles.claimed}>✓</Text>
        ) : claimable ? (
          <Pressable onPress={onClaim} style={({ pressed }) => [styles.claimBtn, pressed && styles.pressed]}>
            <Text style={styles.claimText}>{`+${mission.reward}`}</Text>
          </Pressable>
        ) : (
          <View style={styles.rewardChip}>
            <View style={styles.coinDot} />
            <Text style={styles.reward}>{mission.reward}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function useStats(): AchievementStats {
  return {
    runsPlayed: useGameStore((s) => s.runsPlayed),
    highScore: useGameStore((s) => s.highScore),
    bestLevel: useGameStore((s) => s.bestLevel),
    bestCombo: useGameStore((s) => s.bestCombo),
    lifetimeCoins: useGameStore((s) => s.lifetimeCoins),
    powerupsUsed: useGameStore((s) => s.powerupsUsed),
    totalNearMisses: useGameStore((s) => s.totalNearMisses),
    skinsOwned: useGameStore((s) => s.unlockedSkins.length),
  };
}

function AchievementCard({ ach, stats }: { ach: Achievement; stats: AchievementStats }): React.ReactElement {
  const claimed = useGameStore((s) => s.claimedAchievements.includes(ach.id));
  const claimAchievement = useGameStore((s) => s.claimAchievement);
  const done = isComplete(ach, stats);
  const value = Math.min(achievementValue(ach, stats), ach.target);
  const claimable = done && !claimed;

  const onClaim = () => {
    if (claimAchievement(ach.id) > 0) haptics.success();
  };

  return (
    <View style={[styles.card, claimable && styles.cardClaimable, claimed && styles.cardClaimed]}>
      <Text style={styles.icon}>{ach.icon}</Text>
      <View style={styles.info}>
        <Text style={styles.title}>{ach.title}</Text>
        <Text style={styles.desc}>{ach.desc}</Text>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${progress(ach, stats) * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>{`${value} / ${ach.target}`}</Text>
      </View>
      <View style={styles.right}>
        {claimed ? (
          <Text style={styles.claimed}>✓</Text>
        ) : claimable ? (
          <Pressable onPress={onClaim} style={({ pressed }) => [styles.claimBtn, pressed && styles.pressed]}>
            <Text style={styles.claimText}>{`+${ach.reward}`}</Text>
          </Pressable>
        ) : (
          <View style={styles.rewardChip}>
            <View style={styles.coinDot} />
            <Text style={styles.reward}>{ach.reward}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

/** Achievements: long-term goals with claimable coin rewards. */
export function AchievementsScreen(): React.ReactElement {
  const stats = useStats();
  const totalCoins = useGameStore((s) => s.totalCoins);
  const claimed = useGameStore((s) => s.claimedAchievements);
  const dailyMissionIds = useGameStore((s) => s.dailyMissionIds);
  const ensureDailyMissions = useGameStore((s) => s.ensureDailyMissions);
  const goToMenu = useGameStore((s) => s.goToMenu);

  useEffect(() => {
    ensureDailyMissions();
  }, [ensureDailyMissions]);

  // Claimable first, then in-progress, then claimed.
  const ordered = [...ACHIEVEMENTS].sort((a, b) => rank(a) - rank(b));
  function rank(a: Achievement): number {
    const done = isComplete(a, stats);
    const isClaimed = claimed.includes(a.id);
    if (done && !isClaimed) return 0;
    if (!done) return 1;
    return 2;
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={goToMenu} hitSlop={12} style={styles.back}>
          <Text style={styles.backText}>‹ BACK</Text>
        </Pressable>
        <Text style={styles.headerTitle}>MISSIONS</Text>
        <View style={styles.balance}>
          <View style={styles.coinDot} />
          <Text style={styles.balanceText}>{totalCoins}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionHeader}>DAILY · resets tomorrow</Text>
        {dailyMissionIds.map((id) => (
          <DailyMissionCard key={id} id={id} />
        ))}

        <Text style={[styles.sectionHeader, styles.sectionGap]}>ACHIEVEMENTS</Text>
        {ordered.map((ach) => (
          <AchievementCard key={ach.id} ach={ach} stats={stats} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  back: { minWidth: 72 },
  backText: { color: COLORS.textMuted, fontSize: TYPO.body, fontWeight: '800', letterSpacing: 1 },
  headerTitle: { color: COLORS.text, fontSize: TYPO.heading, fontWeight: '900', letterSpacing: 4 },
  balance: { minWidth: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  balanceText: { color: COIN_GOLD, fontSize: TYPO.heading, fontWeight: '900' },
  list: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl, gap: SPACING.sm },
  sectionHeader: {
    color: COLORS.textMuted,
    fontSize: TYPO.label,
    fontWeight: '900',
    letterSpacing: 3,
    marginBottom: SPACING.xs,
  },
  sectionGap: { marginTop: SPACING.lg },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardClaimable: { borderColor: COIN_GOLD },
  cardClaimed: { opacity: 0.55 },
  icon: { fontSize: 30 },
  info: { flex: 1, gap: 3 },
  title: { color: COLORS.text, fontSize: TYPO.body, fontWeight: '800' },
  desc: { color: COLORS.textMuted, fontSize: TYPO.label, fontWeight: '600' },
  barTrack: {
    marginTop: 4,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  barFill: { height: 5, borderRadius: 3, backgroundColor: COLORS.accent },
  progressText: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  right: { minWidth: 60, alignItems: 'flex-end', justifyContent: 'center' },
  claimBtn: {
    backgroundColor: COIN_GOLD,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 10,
  },
  pressed: { opacity: 0.8 },
  claimText: { color: COLORS.background, fontSize: TYPO.body, fontWeight: '900' },
  claimed: { color: COLORS.accent, fontSize: TYPO.heading, fontWeight: '900' },
  rewardChip: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  reward: { color: COLORS.textMuted, fontSize: TYPO.body, fontWeight: '800' },
  coinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COIN_GOLD,
    borderWidth: 2,
    borderColor: '#FFF3C4',
  },
});
