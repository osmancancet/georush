import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { POWERUP_DEFS, POWERUP } from '../constants/powerups';

interface SlowMoOverlayProps {
  /** Seconds of slow-mo remaining. */
  slowmoTimer: SharedValue<number>;
}

const SLOW_COLOR = POWERUP_DEFS[POWERUP.SLOWMO].color;

/** A subtle violet wash while slow-mo is active (fades out in the last second). */
export function SlowMoOverlay({ slowmoTimer }: SlowMoOverlayProps): React.ReactElement {
  const style = useAnimatedStyle(() => {
    const t = slowmoTimer.value;
    const eased = t > 1 ? 1 : t; // ease out over the final second
    return { opacity: t > 0 ? eased * 0.14 : 0 };
  });
  return <Animated.View pointerEvents="none" style={[styles.overlay, style]} />;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: SLOW_COLOR,
  },
});
