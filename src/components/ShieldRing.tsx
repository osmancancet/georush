import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { POWERUP_DEFS, POWERUP } from '../constants/powerups';

interface ShieldRingProps {
  playerY: SharedValue<number>;
  /** 1 while a shield is held. */
  shieldActive: SharedValue<number>;
  groundY: number;
  left: number;
  size: number;
}

const SHIELD_COLOR = POWERUP_DEFS[POWERUP.SHIELD].color;
const PAD = 9;

/** A cyan ring around the player that shows while a shield is held. */
export function ShieldRing({ playerY, shieldActive, groundY, left, size }: ShieldRingProps): React.ReactElement {
  const style = useAnimatedStyle(() => {
    // Scalar-only while no shield is held — which is most of a run — so
    // Reanimated bails out instead of pushing a native update every frame.
    if (shieldActive.value <= 0) return { opacity: 0 };
    return {
      opacity: 1,
      transform: [{ translateY: playerY.value }],
    };
  });

  const ringSize = size + PAD * 2;
  return (
    // shouldRasterizeIOS: a bordered ring over a transparent background can't
    // get a cached shadowPath, so its glow would re-render offscreen every
    // frame. Size is fixed; only translateY animates.
    <Animated.View
      pointerEvents="none"
      shouldRasterizeIOS
      style={[
        styles.ring,
        { width: ringSize, height: ringSize, left: left - PAD, top: groundY - size - PAD },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    borderRadius: 12,
    borderWidth: 3,
    borderColor: SHIELD_COLOR,
    backgroundColor: 'transparent',
    shadowColor: SHIELD_COLOR,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 6,
  },
});
