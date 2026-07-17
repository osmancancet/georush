import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { themeForLevel, THEME_GROUNDS } from '../constants/themes';

interface GroundProps {
  /** Y of the ground line. */
  groundY: number;
  /** Live level; the zone colour is derived from it on the UI thread so that a
   *  zone change costs no React render. */
  level: SharedValue<number>;
}

/** A single crisp line the player and obstacles run along. */
export function Ground({ groundY, level }: GroundProps): React.ReactElement {
  const style = useAnimatedStyle(() => ({
    backgroundColor: THEME_GROUNDS[themeForLevel(level.value)],
  }));

  return <Animated.View style={[styles.line, { top: groundY }, style]} pointerEvents="none" />;
}

const styles = StyleSheet.create({
  line: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
  },
});
