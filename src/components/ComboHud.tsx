import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedReaction,
  withTiming,
  withSequence,
  withDelay,
  type SharedValue,
} from 'react-native-reanimated';

import { AnimatedNumber } from './AnimatedNumber';
import { COLORS, TYPO } from '../constants/theme';

const COIN_GOLD = '#FFD740';

interface ComboHudProps {
  /** Current combo count (0 = inactive). */
  combo: SharedValue<number>;
  /** Bonus coins from the latest near-miss. */
  bonus: SharedValue<number>;
  /** Increments on every near-miss — retriggers the popup. */
  tick: SharedValue<number>;
}

/**
 * Shows the live near-miss combo ("COMBO ×N") plus a floating "+bonus" that
 * pops on each tight clear. Entirely UI-thread driven: the engine bumps `tick`
 * and the reaction below replays the animation, so a near-miss no longer
 * re-renders GameScreen (which used to restart the whole frame loop).
 */
export function ComboHud({ combo, bonus, tick }: ComboHudProps): React.ReactElement {
  const scale = useSharedValue(1);
  const popOpacity = useSharedValue(0);
  const popY = useSharedValue(0);

  useAnimatedReaction(
    () => tick.value,
    (current, previous) => {
      if (previous === null || current === previous || current <= 0) return;
      scale.value = withSequence(withTiming(1.3, { duration: 110 }), withTiming(1, { duration: 160 }));
      popOpacity.value = withSequence(
        withTiming(1, { duration: 90 }),
        withDelay(350, withTiming(0, { duration: 340 })),
      );
      popY.value = withSequence(withTiming(0, { duration: 0 }), withTiming(-36, { duration: 780 }));
    },
  );

  // Always mounted, toggled by opacity — the same trick ObstacleView uses, so a
  // combo starting/ending never remounts a view mid-run.
  const comboStyle = useAnimatedStyle(() => {
    if (combo.value < 2) return { opacity: 0 };
    return { opacity: 1, transform: [{ scale: scale.value }] };
  });
  const popStyle = useAnimatedStyle(() => {
    if (popOpacity.value <= 0) return { opacity: 0 };
    return { opacity: popOpacity.value, transform: [{ translateY: popY.value }] };
  });

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.View style={[styles.popWrap, popStyle]}>
        <AnimatedNumber value={bonus} prefix="NEAR MISS  +" style={styles.pop} />
      </Animated.View>
      <Animated.View style={comboStyle}>
        <AnimatedNumber value={combo} prefix="COMBO ×" style={styles.combo} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 198,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  popWrap: {
    position: 'absolute',
  },
  pop: {
    color: COIN_GOLD,
    fontSize: TYPO.body,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  combo: {
    color: COLORS.accent,
    fontSize: TYPO.heading,
    fontWeight: '900',
    letterSpacing: 3,
    textAlign: 'center',
    textShadowColor: COLORS.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
});
