import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, SPACING, TYPO } from '../constants/theme';
import { useGameStore } from '../store/gameStore';
import { claimableIds, type AchievementStats } from '../constants/achievements';
import { MISSION_BY_ID } from '../constants/dailyMissions';
import { todayKey } from '../utils/date';
import { haptics } from '../utils/haptics';
import { sound } from '../utils/sound';
import { leaderboard } from '../utils/leaderboard';
import { NeonButton } from '../components/NeonButton';
import { BannerAdSlot } from '../components/BannerAdSlot';

const COIN_GOLD = '#FFD740';

/** Main menu: branding, stats, daily reward, start + shop, and a bottom banner. */
export function MenuScreen(): React.ReactElement {
  const highScore = useGameStore((s) => s.highScore);
  const bestLevel = useGameStore((s) => s.bestLevel);
  const totalCoins = useGameStore((s) => s.totalCoins);
  const lastDailyClaim = useGameStore((s) => s.lastDailyClaim);
  const dailyStreak = useGameStore((s) => s.dailyStreak);
  const startGame = useGameStore((s) => s.startGame);
  const openShop = useGameStore((s) => s.openShop);
  const openAchievements = useGameStore((s) => s.openAchievements);
  const claimDaily = useGameStore((s) => s.claimDaily);
  const muted = useGameStore((s) => s.muted);
  const toggleMute = useGameStore((s) => s.toggleMute);

  const stats: AchievementStats = {
    runsPlayed: useGameStore((s) => s.runsPlayed),
    highScore,
    bestLevel,
    bestCombo: useGameStore((s) => s.bestCombo),
    lifetimeCoins: useGameStore((s) => s.lifetimeCoins),
    powerupsUsed: useGameStore((s) => s.powerupsUsed),
    totalNearMisses: useGameStore((s) => s.totalNearMisses),
    skinsOwned: useGameStore((s) => s.unlockedSkins.length),
  };
  const claimedAchievements = useGameStore((s) => s.claimedAchievements);
  const ensureDailyMissions = useGameStore((s) => s.ensureDailyMissions);
  const dailyMissionIds = useGameStore((s) => s.dailyMissionIds);
  const dailyProgress = useGameStore((s) => s.dailyProgress);
  const dailyClaimedMissions = useGameStore((s) => s.dailyClaimedMissions);

  useEffect(() => {
    ensureDailyMissions();
  }, [ensureDailyMissions]);

  const dailyClaimable = dailyMissionIds.filter((id) => {
    const m = MISSION_BY_ID[id];
    return m && (dailyProgress[id] ?? 0) >= m.target && !dailyClaimedMissions.includes(id);
  }).length;
  const claimableCount = claimableIds(stats, claimedAchievements).length + dailyClaimable;
  // Daily missions existed but were buried behind the trophy icon, so players
  // never discovered them. Surfaced as a labelled card below.
  const missionsDone = dailyMissionIds.filter((id) => {
    const m = MISSION_BY_ID[id];
    return m && (dailyProgress[id] ?? 0) >= m.target;
  }).length;

  const [claimed, setClaimed] = useState<number | null>(null);
  const canClaim = lastDailyClaim !== todayKey();

  const onStart = () => {
    haptics.medium();
    sound.play('button');
    startGame();
  };

  const onOpenShop = () => {
    sound.play('button');
    openShop();
  };

  const onOpenAchievements = () => {
    sound.play('button');
    openAchievements();
  };

  const onLeaderboard = () => {
    sound.play('button');
    void (async () => {
      const result = await leaderboard.present();
      if (result === 'ok' || result === 'unsupported') return;
      // Anything else has to be said out loud. Apple only runs its
      // authentication handler once per launch, so a signed-out player can't be
      // re-prompted from here — telling them where to fix it is all we can do,
      // and it beats a button that appears broken.
      Alert.alert(
        result === 'not-signed-in' ? 'Game Center kapalı' : 'Sıralama açılamadı',
        result === 'not-signed-in'
          ? 'Sıralamayı görmek için Game Center’a giriş yap:\nAyarlar → Game Center.\nSonra oyunu yeniden başlat.'
          : 'Şu an bağlanılamadı. İnternetini kontrol edip tekrar dene.',
        [{ text: 'Tamam' }],
      );
    })();
  };

  const onToggleMute = () => {
    haptics.light();
    toggleMute();
  };

  const onClaim = () => {
    const reward = claimDaily();
    if (reward > 0) {
      setClaimed(reward);
      haptics.success();
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      {/* Top bar: missions trophy + coin balance */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Pressable onPress={onOpenAchievements} style={({ pressed }) => [styles.trophy, pressed && styles.pressed]}>
            <Text style={styles.trophyIcon}>🏆</Text>
            {claimableCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{claimableCount}</Text>
              </View>
            ) : null}
          </Pressable>
          {leaderboard.supported ? (
            <Pressable onPress={onLeaderboard} style={({ pressed }) => [styles.trophy, pressed && styles.pressed]}>
              <Text style={styles.trophyIcon}>🏅</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={onToggleMute} style={({ pressed }) => [styles.trophy, pressed && styles.pressed]}>
            <Text style={styles.trophyIcon}>{muted ? '🔇' : '🔊'}</Text>
          </Pressable>
        </View>
        <View style={styles.balance}>
          <View style={styles.coinDot} />
          <Text style={styles.balanceText}>{totalCoins}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>GEO</Text>
          <Text style={styles.titleAccent}>RUSH</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>BEST</Text>
            <Text style={styles.statValue}>{highScore}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statLabel}>MAX LEVEL</Text>
            <Text style={styles.statValue}>{bestLevel}</Text>
          </View>
        </View>

        {canClaim ? (
          <Pressable onPress={onClaim} style={({ pressed }) => [styles.daily, pressed && styles.pressed]}>
            <Text style={styles.dailyTitle}>🎁 DAILY REWARD</Text>
            <Text style={styles.dailySub}>
              {dailyStreak > 0 ? `Tap to claim · ${dailyStreak}-day streak` : 'Tap to claim'}
            </Text>
          </Pressable>
        ) : claimed != null ? (
          <Text style={styles.claimedText}>{`+${claimed} coins claimed! 🎉`}</Text>
        ) : (
          <Text style={styles.claimedText}>{`Daily claimed · ${dailyStreak}-day streak 🔥`}</Text>
        )}

        <Pressable
          onPress={onOpenAchievements}
          style={({ pressed }) => [styles.missions, dailyClaimable > 0 && styles.missionsReady, pressed && styles.pressed]}
        >
          <Text style={styles.missionsTitle}>🎯 DAILY MISSIONS</Text>
          <Text style={[styles.missionsSub, dailyClaimable > 0 && styles.missionsSubReady]}>
            {dailyClaimable > 0
              ? `${dailyClaimable} ready to claim — tap!`
              : `${missionsDone}/${dailyMissionIds.length} done today`}
          </Text>
        </Pressable>

        <View style={styles.actions}>
          <NeonButton label="Tap to Start" onPress={onStart} />
          <NeonButton label="Shop" variant="outline" onPress={onOpenShop} />
        </View>
      </View>

      <BannerAdSlot />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  trophy: {
    backgroundColor: COLORS.surface,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophyIcon: { fontSize: 22 },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: COLORS.obstacle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: COLORS.text, fontSize: 12, fontWeight: '900' },
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 999,
  },
  coinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COIN_GOLD,
    borderWidth: 2,
    borderColor: '#FFF3C4',
  },
  balanceText: { color: COIN_GOLD, fontSize: TYPO.body, fontWeight: '900' },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.xl,
  },
  titleBlock: { alignItems: 'center' },
  title: { color: COLORS.text, fontSize: TYPO.hero, fontWeight: '900', letterSpacing: 6, lineHeight: TYPO.hero },
  titleAccent: {
    color: COLORS.accent,
    fontSize: TYPO.hero,
    fontWeight: '900',
    letterSpacing: 6,
    lineHeight: TYPO.hero,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg },
  stat: { alignItems: 'center', gap: SPACING.xs, minWidth: 96 },
  statDivider: { width: 1, height: 40, backgroundColor: COLORS.surface },
  statLabel: { color: COLORS.textMuted, fontSize: TYPO.label, fontWeight: '700', letterSpacing: 3 },
  statValue: { color: COLORS.text, fontSize: TYPO.title, fontWeight: '800' },
  daily: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COIN_GOLD,
  },
  pressed: { opacity: 0.8 },
  dailyTitle: { color: COIN_GOLD, fontSize: TYPO.body, fontWeight: '900', letterSpacing: 2 },
  dailySub: { color: COLORS.textMuted, fontSize: TYPO.label, fontWeight: '600' },
  claimedText: { color: COLORS.textMuted, fontSize: TYPO.label, fontWeight: '700', letterSpacing: 1 },
  missions: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  missionsReady: { borderColor: COLORS.accent },
  missionsTitle: { color: COLORS.text, fontSize: TYPO.body, fontWeight: '900', letterSpacing: 2 },
  missionsSub: { color: COLORS.textMuted, fontSize: TYPO.label, fontWeight: '600' },
  missionsSubReady: { color: COLORS.accent, fontWeight: '900' },
  actions: { alignItems: 'center', gap: SPACING.md },
});
