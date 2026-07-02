import React, { useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, SPACING, TYPO } from '../constants/theme';
import { useGameStore } from '../store/gameStore';
import { AdManager } from '../ads/AdManager';
import { NeonButton } from '../components/NeonButton';
import { BannerAdSlot } from '../components/BannerAdSlot';

/**
 * Game Over: final + best score, retry and menu actions, bottom banner.
 *
 * Retrying tries to show an interstitial first (gated by the 90s cooldown in
 * AdManager); the game only restarts once the ad is dismissed (or skipped).
 */
export function GameOverScreen(): React.ReactElement {
  const score = useGameStore((s) => s.score);
  const level = useGameStore((s) => s.level);
  const runMaxCombo = useGameStore((s) => s.runMaxCombo);
  const runCoins = useGameStore((s) => s.runCoins);
  const totalCoins = useGameStore((s) => s.totalCoins);
  const highScore = useGameStore((s) => s.highScore);
  const startGame = useGameStore((s) => s.startGame);
  const goToMenu = useGameStore((s) => s.goToMenu);

  const isNewBest = score > 0 && score >= highScore;

  const handleRetry = useCallback(() => {
    AdManager.showInterstitial(() => startGame());
  }, [startGame]);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.content}>
        <Text style={styles.heading}>GAME OVER</Text>

        <View style={styles.scoreBlock}>
          <Text style={styles.scoreLabel}>SCORE</Text>
          <Text style={styles.scoreValue}>{score}</Text>
          <Text style={styles.reachedLevel}>{`REACHED LEVEL ${level}`}</Text>
          {runMaxCombo >= 2 ? (
            <Text style={styles.combo}>{`BEST COMBO ×${runMaxCombo}`}</Text>
          ) : null}
          {isNewBest ? (
            <Text style={styles.newBest}>NEW BEST!</Text>
          ) : (
            <Text style={styles.best}>BEST {highScore}</Text>
          )}
        </View>

        <View style={styles.coinsBlock}>
          <View style={styles.coinDot} />
          <Text style={styles.coinsEarned}>{`+${runCoins}`}</Text>
          <Text style={styles.coinsTotal}>{`(${totalCoins} total)`}</Text>
        </View>

        <View style={styles.actions}>
          <NeonButton label="Play Again" onPress={handleRetry} />
          <NeonButton label="Menu" variant="outline" onPress={goToMenu} />
        </View>
      </View>

      <BannerAdSlot />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.xl,
  },
  heading: {
    color: COLORS.obstacle,
    fontSize: TYPO.heading,
    fontWeight: '900',
    letterSpacing: 6,
  },
  scoreBlock: {
    alignItems: 'center',
    gap: SPACING.xs,
  },
  scoreLabel: {
    color: COLORS.textMuted,
    fontSize: TYPO.label,
    fontWeight: '700',
    letterSpacing: 4,
  },
  scoreValue: {
    color: COLORS.text,
    fontSize: TYPO.hero,
    fontWeight: '900',
  },
  reachedLevel: {
    color: COLORS.accent,
    fontSize: TYPO.body,
    fontWeight: '800',
    letterSpacing: 3,
    marginTop: SPACING.xs,
  },
  combo: {
    color: '#FFD740',
    fontSize: TYPO.body,
    fontWeight: '800',
    letterSpacing: 2,
  },
  newBest: {
    color: COLORS.accent,
    fontSize: TYPO.body,
    fontWeight: '800',
    letterSpacing: 3,
    marginTop: SPACING.xs,
  },
  best: {
    color: COLORS.textMuted,
    fontSize: TYPO.body,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: SPACING.xs,
  },
  coinsBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  coinDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFD740',
    borderWidth: 2,
    borderColor: '#FFF3C4',
  },
  coinsEarned: {
    color: '#FFD740',
    fontSize: TYPO.heading,
    fontWeight: '900',
  },
  coinsTotal: {
    color: COLORS.textMuted,
    fontSize: TYPO.body,
    fontWeight: '700',
  },
  actions: {
    alignItems: 'center',
    gap: SPACING.md,
  },
});
