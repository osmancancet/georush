import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
} from 'react-native-reanimated';

import { COLORS, TYPO } from '../constants/theme';

const COIN_GOLD = '#FFD740';

interface ComboHudProps {
  /** Current combo count (0 = inactive). */
  combo: number;
  /** Bonus coins from the latest near-miss. */
  bonus: number;
  /** Increments on every near-miss — used to retrigger the popup. */
  tick: number;
}

/**
 * Shows the live near-miss combo ("COMBO ×N") plus a floating "+bonus" that
 * pops on each tight clear. Driven by React props pushed from the engine.
 */
export function ComboHud({ combo, bonus, tick }: ComboHudProps): React.ReactElement {
  const scale = useSharedValue(1);
  const popOpacity = useSharedValue(0);
  const popY = useSharedValue(0);

  useEffect(() => {
    if (tick <= 0) return;
    scale.value = withSequence(withTiming(1.3, { duration: 110 }), withTiming(1, { duration: 160 }));
    popOpacity.value = withSequence(
      withTiming(1, { duration: 90 }),
      withDelay(350, withTiming(0, { duration: 340 })),
    );
    popY.value = withSequence(withTiming(0, { duration: 0 }), withTiming(-36, { duration: 780 }));
  }, [tick, scale, popOpacity, popY]);

  const comboStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const popStyle = useAnimatedStyle(() => ({ opacity: popOpacity.value, transform: [{ translateY: popY.value }] }));

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.Text style={[styles.pop, popStyle]}>{`NEAR MISS  +${bonus}`}</Animated.Text>
      {combo >= 2 ? (
        <Animated.Text style={[styles.combo, comboStyle]}>{`COMBO ×${combo}`}</Animated.Text>
      ) : null}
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
  pop: {
    position: 'absolute',
    color: COIN_GOLD,
    fontSize: TYPO.body,
    fontWeight: '900',
    letterSpacing: 1,
  },
  combo: {
    color: COLORS.accent,
    fontSize: TYPO.heading,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: COLORS.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
});
