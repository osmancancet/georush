import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { GAME_CONFIG } from '../constants/config';
import type { CoinData } from '../game/types';

const COIN_GOLD = '#FFD740';

interface CoinViewProps {
  index: number;
  coins: SharedValue<CoinData[]>;
}

/** One pooled collectible coin — a neon-gold disc that scrolls in with the world. */
function CoinViewComponent({ index, coins }: CoinViewProps): React.ReactElement {
  const style = useAnimatedStyle(() => {
    const c = coins.value[index];
    const r = GAME_CONFIG.COIN_RADIUS;
    return {
      opacity: c.active ? 1 : 0,
      transform: [{ translateX: c.x - r }, { translateY: c.y - r }],
    };
  });

  return <Animated.View style={[styles.coin, style]} />;
}

export const CoinView = React.memo(CoinViewComponent);

const styles = StyleSheet.create({
  coin: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: GAME_CONFIG.COIN_RADIUS * 2,
    height: GAME_CONFIG.COIN_RADIUS * 2,
    borderRadius: GAME_CONFIG.COIN_RADIUS,
    backgroundColor: COIN_GOLD,
    borderWidth: 2,
    borderColor: '#FFF3C4',
    shadowColor: COIN_GOLD,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 6,
  },
});
