import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { POWERUP, POWERUP_CONFIG, POWERUP_DEFS } from '../constants/powerups';
import type { PowerConfig } from '../constants/upgrades';

interface PowerUpHudProps {
  shieldActive: SharedValue<number>;
  magnetTimer: SharedValue<number>;
  slowmoTimer: SharedValue<number>;
  doubleTimer: SharedValue<number>;
  ghostTimer: SharedValue<number>;
  /** Harmful RUSH speed-up — shown so the player knows WHY the world lurched. */
  rushTimer: SharedValue<number>;
  /** The player's *upgraded* durations. The bar has to drain against the real
   *  maximum — against the base constants an upgraded magnet sat full for
   *  seconds before it started moving. */
  powerConfig: PowerConfig;
}

const BAR_WIDTH = 52;

/** A chip for a timed power-up: icon + a draining bar. */
function TimedChip({
  timer,
  duration,
  symbol,
  color,
}: {
  timer: SharedValue<number>;
  duration: number;
  symbol: string;
  color: string;
}): React.ReactElement {
  const wrapStyle = useAnimatedStyle(() => ({ opacity: timer.value > 0 ? 1 : 0 }));
  const fillStyle = useAnimatedStyle(() => ({
    width: Math.max(0, Math.min(1, timer.value / duration)) * BAR_WIDTH,
  }));
  return (
    <Animated.View style={[styles.chip, wrapStyle]}>
      <Text style={styles.symbol}>{symbol}</Text>
      <View style={styles.bar}>
        <Animated.View style={[styles.fill, { backgroundColor: color }, fillStyle]} />
      </View>
    </Animated.View>
  );
}

/** Top-right stack of currently-active power-ups. */
export function PowerUpHud({
  shieldActive,
  magnetTimer,
  slowmoTimer,
  doubleTimer,
  ghostTimer,
  rushTimer,
  powerConfig,
}: PowerUpHudProps): React.ReactElement {
  const shieldStyle = useAnimatedStyle(() => ({ opacity: shieldActive.value > 0 ? 1 : 0 }));

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.View style={[styles.chip, shieldStyle]}>
        <Text style={styles.symbol}>{POWERUP_DEFS[POWERUP.SHIELD].symbol}</Text>
        <View style={[styles.bar, { backgroundColor: POWERUP_DEFS[POWERUP.SHIELD].color }]} />
      </Animated.View>
      <TimedChip
        timer={magnetTimer}
        duration={powerConfig.magnetSeconds}
        symbol={POWERUP_DEFS[POWERUP.MAGNET].symbol}
        color={POWERUP_DEFS[POWERUP.MAGNET].color}
      />
      <TimedChip
        timer={slowmoTimer}
        duration={powerConfig.slowmoSeconds}
        symbol={POWERUP_DEFS[POWERUP.SLOWMO].symbol}
        color={POWERUP_DEFS[POWERUP.SLOWMO].color}
      />
      <TimedChip
        timer={doubleTimer}
        duration={powerConfig.doubleSeconds}
        symbol={POWERUP_DEFS[POWERUP.DOUBLE].symbol}
        color={POWERUP_DEFS[POWERUP.DOUBLE].color}
      />
      <TimedChip
        timer={ghostTimer}
        duration={powerConfig.ghostSeconds}
        symbol={POWERUP_DEFS[POWERUP.GHOST].symbol}
        color={POWERUP_DEFS[POWERUP.GHOST].color}
      />
      <TimedChip
        timer={rushTimer}
        duration={POWERUP_CONFIG.RUSH_SECONDS}
        symbol={POWERUP_DEFS[POWERUP.RUSH].symbol}
        color={POWERUP_DEFS[POWERUP.RUSH].color}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 150,
    right: 16,
    alignItems: 'flex-end',
    gap: 8,
  },
  chip: {
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(28,28,30,0.85)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  symbol: {
    fontSize: 20,
  },
  bar: {
    width: BAR_WIDTH,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
  },
});
