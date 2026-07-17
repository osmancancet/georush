import React from 'react';
import { StyleSheet } from 'react-native';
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

interface LevelUpFlashProps {
  level: SharedValue<number>;
}

/**
 * Briefly flashes "LEVEL N" in the centre of the screen whenever the player
 * advances a level. Non-interactive overlay — never blocks taps/jumps.
 * Watches the engine's shared value, so a level gain costs no React render.
 */
export function LevelUpFlash({ level }: LevelUpFlashProps): React.ReactElement {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useAnimatedReaction(
    () => level.value,
    (current, previous) => {
      if (previous === null || current <= previous || current <= 1) return;
      opacity.value = withSequence(
        withTiming(1, { duration: 160 }),
        withDelay(450, withTiming(0, { duration: 420 })),
      );
      scale.value = withSequence(withTiming(1.15, { duration: 200 }), withTiming(1, { duration: 220 }));
    },
  );

  const animatedStyle = useAnimatedStyle(() => {
    if (opacity.value <= 0) return { opacity: 0 };
    return { opacity: opacity.value, transform: [{ scale: scale.value }] };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, animatedStyle]}>
      <AnimatedNumber value={level} prefix="LEVEL " style={styles.text} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: '34%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  text: {
    color: COLORS.accent,
    fontSize: TYPO.title,
    fontWeight: '900',
    letterSpacing: 6,
    textAlign: 'center',
    textShadowColor: COLORS.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
});
