import React from 'react';
import { Text, TextInput, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedReaction,
  useAnimatedProps,
  withTiming,
  withSequence,
  withDelay,
  type SharedValue,
} from 'react-native-reanimated';

import { TYPO } from '../constants/theme';
import { themeForLevel, THEME_ACCENTS, THEME_NAMES } from '../constants/themes';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

interface ZoneFlashProps {
  /** Live level; the zone is derived from it on the UI thread. */
  level: SharedValue<number>;
}

/**
 * Announces a new zone with a quick full-screen accent flash and a centred
 * "ZONE · NAME" banner. Non-interactive.
 *
 * Entirely UI-thread driven. This used to take the zone as React props, which
 * meant every zone change was a React commit — and a commit mid-run makes
 * Reanimated clone the shadow tree and pause its own commits, so the frame loop
 * kept running while its frames stopped reaching the screen. A hitch landed at
 * exactly the moment a new zone arrived, which is precisely when players
 * noticed it.
 */
export function ZoneFlash({ level }: ZoneFlashProps): React.ReactElement {
  const flash = useSharedValue(0);
  const bannerOpacity = useSharedValue(0);
  const bannerScale = useSharedValue(0.85);

  useAnimatedReaction(
    () => themeForLevel(level.value),
    (current, previous) => {
      if (previous === null || current === previous) return;
      flash.value = withSequence(withTiming(0.22, { duration: 120 }), withTiming(0, { duration: 520 }));
      bannerOpacity.value = withSequence(
        withTiming(1, { duration: 160 }),
        withDelay(700, withTiming(0, { duration: 420 })),
      );
      bannerScale.value = withSequence(withTiming(1.12, { duration: 200 }), withTiming(1, { duration: 240 }));
    },
  );

  const flashStyle = useAnimatedStyle(() => {
    if (flash.value <= 0) return { opacity: 0 };
    return { opacity: flash.value, backgroundColor: THEME_ACCENTS[themeForLevel(level.value)] };
  });

  const bannerStyle = useAnimatedStyle(() => {
    if (bannerOpacity.value <= 0) return { opacity: 0 };
    return { opacity: bannerOpacity.value, transform: [{ scale: bannerScale.value }] };
  });

  const accentStyle = useAnimatedStyle(() => {
    const accent = THEME_ACCENTS[themeForLevel(level.value)];
    return { color: accent };
  });

  const nameStyle = useAnimatedStyle(() => {
    const accent = THEME_ACCENTS[themeForLevel(level.value)];
    return { color: accent, textShadowColor: accent };
  });

  const nameProps = useAnimatedProps(() => {
    const text = THEME_NAMES[themeForLevel(level.value)];
    return { text, defaultValue: text };
  });

  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.flash, flashStyle]} />
      <Animated.View pointerEvents="none" style={[styles.banner, bannerStyle]}>
        <Animated.Text style={[styles.label, accentStyle]}>ZONE</Animated.Text>
        <AnimatedTextInput
          pointerEvents="none"
          editable={false}
          focusable={false}
          caretHidden
          underlineColorAndroid="transparent"
          animatedProps={nameProps}
          style={[styles.name, nameStyle]}
        />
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
    textAlign: 'center',
    padding: 0,
    includeFontPadding: false,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
});
