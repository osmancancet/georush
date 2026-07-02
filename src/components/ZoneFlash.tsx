import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
} from 'react-native-reanimated';

import { TYPO } from '../constants/theme';

interface ZoneFlashProps {
  /** Current theme/zone index. */
  themeIndex: number;
  /** Zone name to announce. */
  name: string;
  /** Theme accent colour for the flash + banner. */
  accent: string;
}

/**
 * Announces a new zone with a quick full-screen accent flash and a centred
 * "ZONE · NAME" banner whenever the theme changes. Non-interactive.
 */
export function ZoneFlash({ themeIndex, name, accent }: ZoneFlashProps): React.ReactElement {
  const prevIndex = useRef(themeIndex);
  const flash = useSharedValue(0);
  const bannerOpacity = useSharedValue(0);
  const bannerScale = useSharedValue(0.85);

  useEffect(() => {
    if (themeIndex === prevIndex.current) return;
    prevIndex.current = themeIndex;
    flash.value = withSequence(withTiming(0.22, { duration: 120 }), withTiming(0, { duration: 520 }));
    bannerOpacity.value = withSequence(
      withTiming(1, { duration: 160 }),
      withDelay(700, withTiming(0, { duration: 420 })),
    );
    bannerScale.value = withSequence(withTiming(1.12, { duration: 200 }), withTiming(1, { duration: 240 }));
  }, [themeIndex, flash, bannerOpacity, bannerScale]);

  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const bannerStyle = useAnimatedStyle(() => ({
    opacity: bannerOpacity.value,
    transform: [{ scale: bannerScale.value }],
  }));

  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.flash, { backgroundColor: accent }, flashStyle]} />
      <Animated.View pointerEvents="none" style={[styles.banner, bannerStyle]}>
        <Text style={[styles.label, { color: accent }]}>ZONE</Text>
        <Text style={[styles.name, { color: accent, textShadowColor: accent }]}>{name}</Text>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  flash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  banner: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  label: {
    fontSize: TYPO.label,
    fontWeight: '800',
    letterSpacing: 6,
  },
  name: {
    fontSize: TYPO.title,
    fontWeight: '900',
    letterSpacing: 6,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
});
