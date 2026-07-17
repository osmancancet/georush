import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { AnimatedNumber } from './AnimatedNumber';
import { TYPO } from '../constants/theme';

const COIN_GOLD = '#FFD740';

interface CoinHudProps {
  /** Live coin count for this run, read on the UI thread. */
  runCoins: SharedValue<number>;
  /** Pulses 0→1→0 on each pickup for a little bump. */
  coinPulse: SharedValue<number>;
}

/** Live in-run coin counter, top-left, that bumps when a coin is grabbed. */
export function CoinHud({ runCoins, coinPulse }: CoinHudProps): React.ReactElement {
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + coinPulse.value * 0.35 }] }));

  return (
    // pointerEvents none on the wrapper as well as the number: the whole screen
    // is a Pressable that jumps on touch, and nothing in the HUD may swallow it.
    <Animated.View pointerEvents="none" style={[styles.wrap, style]}>
      <View style={styles.coin} />
      <AnimatedNumber value={runCoins} style={styles.count} />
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
