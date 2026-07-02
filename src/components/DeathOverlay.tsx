import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { COLORS } from '../constants/theme';

interface DeathOverlayProps {
  /** 0..~0.5 flash opacity driven by the engine on collision. */
  flashOpacity: SharedValue<number>;
}

/** A red full-screen flash that pops on death (paired with the screen shake). */
export function DeathOverlay({ flashOpacity }: DeathOverlayProps): React.ReactElement {
  const style = useAnimatedStyle(() => ({ opacity: flashOpacity.value }));
  return <Animated.View pointerEvents="none" style={[styles.overlay, style]} />;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.obstacle,
  },
});
