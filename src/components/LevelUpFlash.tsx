import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
} from 'react-native-reanimated';

import { useGameStore } from '../store/gameStore';
import { COLORS, TYPO } from '../constants/theme';

/**
 * Briefly flashes "LEVEL N" in the centre of the screen whenever the player
 * advances a level. Non-interactive overlay — never blocks taps/jumps.
 */
export function LevelUpFlash(): React.ReactElement {
  const level = useGameStore((s) => s.level);
  const previousLevel = useRef(level);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    if (level > previousLevel.current && level > 1) {
      opacity.value = withSequence(
        withTiming(1, { duration: 160 }),
        withDelay(450, withTiming(0, { duration: 420 })),
      );
      scale.value = withSequence(
        withTiming(1.15, { duration: 200 }),
        withTiming(1, { duration: 220 }),
      );
    }
    previousLevel.current = level;
  }, [level, opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, animatedStyle]}>
      <Text style={styles.text}>{`LEVEL ${level}`}</Text>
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
    textShadowColor: COLORS.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
});
