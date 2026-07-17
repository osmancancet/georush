import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { GAME_CONFIG } from '../constants/config';
import type { CoinData } from '../game/types';

const COIN_GOLD = '#FFD740';
const COIN_RIM = '#FFF3C4';
const R = GAME_CONFIG.COIN_RADIUS;
const RIM = 2;

interface CoinViewProps {
  index: number;
  coins: SharedValue<CoinData[]>;
}

/** One pooled collectible coin — a neon-gold disc that scrolls in with the world. */
function CoinViewComponent({ index, coins }: CoinViewProps): React.ReactElement {
  const style = useAnimatedStyle(() => {
    const c = coins.value[index];
    // Inactive slots return a scalar-only style on purpose: Reanimated's
    // bail-out is a shallow `!==` compare, and a fresh `transform` array never
    // compares equal — so returning one here would push a native update every
    // frame for a coin nobody can see. Most of the 12 slots are idle at any time.
    if (!c.active) return { opacity: 0 };
    return {
      opacity: 1,
      transform: [{ translateX: c.x - R }, { translateY: c.y - R }],
    };
  });

  return (
    <Animated.View style={[styles.coin, style]}>
      <View style={styles.core} />
    </Animated.View>
  );
}

export const CoinView = React.memo(CoinViewComponent);

const styles = StyleSheet.create({
  // A pale rim disc carrying the glow, with the gold core nested inside. This is
  // pixel-identical to the old `borderWidth: 2` + `borderColor` version, but an
  // opaque border-less view keeps Core Animation's fast border/background path
  // (a non-zero borderWidth with an opaque borderColor drops it onto a slow path
  // that allocates separate background + border layers per coin).
  // NOTE: do NOT add `overflow: 'hidden'` to win the fast path a different way —
  // clipsToBounds lands on this same layer and masksToBounds kills the glow.
  coin: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: R * 2,
    height: R * 2,
    borderRadius: R,
    backgroundColor: COIN_RIM,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COIN_GOLD,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 6,
  },
  core: {
    width: (R - RIM) * 2,
    height: (R - RIM) * 2,
    borderRadius: R - RIM,
    backgroundColor: COIN_GOLD,
  },
});
