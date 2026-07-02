import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useGameStore } from '../store/gameStore';
import { TYPO } from '../constants/theme';

const COIN_GOLD = '#FFD740';

interface CoinHudProps {
  /** Pulses 0→1→0 on each pickup for a little bump. */
  coinPulse: SharedValue<number>;
}

/** Live in-run coin counter, top-left, that bumps when a coin is grabbed. */
export function CoinHud({ coinPulse }: CoinHudProps): React.ReactElement {
  const runCoins = useGameStore((s) => s.runCoins);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + coinPulse.value * 0.35 }] }));

  return (
    <Animated.View style={[styles.wrap, style]}>
      <View style={styles.coin} />
      <Text style={styles.count}>{runCoins}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 68,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  coin: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COIN_GOLD,
    borderWidth: 2,
    borderColor: '#FFF3C4',
  },
  count: {
    color: COIN_GOLD,
    fontSize: TYPO.heading,
    fontWeight: '900',
  },
});
