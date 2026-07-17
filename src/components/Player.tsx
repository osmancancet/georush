import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { SkinShape } from '../constants/skins';

interface PlayerProps {
  /** Vertical offset shared value (0 at rest, negative = airborne). */
  playerY: SharedValue<number>;
  /** Seconds of ghost remaining — the body fades while phasing. */
  ghostTimer: SharedValue<number>;
  /** Ground baseline Y (the player's bottom edge sits here at rest). */
  groundY: number;
  /** Left edge X. */
  left: number;
  /** Edge length. */
  size: number;
  /** Equipped skin body colour. */
  color: string;
  /** Equipped skin glow colour. */
  glow: string;
  /** Equipped skin silhouette. */
  shape: SkinShape;
}

/** The geometric hero. Pure presentation — physics live in the engine. The
 *  shape is cosmetic only; collision always uses the square size×size box. */
export function Player({ playerY, ghostTimer, groundY, left, size, color, glow, shape }: PlayerProps): React.ReactElement {
  // A diamond is just the square body rotated 45°.
  const rotate = shape === 'diamond' ? '45deg' : '0deg';
  const animatedStyle = useAnimatedStyle(() => {
    // Phasing has to be legible from the body itself, not just a HUD chip: while
    // Ghost is up the player passes through obstacles, and a solid body sailing
    // through a wall reads as a collision bug rather than a power-up. The last
    // second pulses so the effect visibly runs out instead of just ending.
    let opacity = 1;
    if (ghostTimer.value > 0) {
      opacity = ghostTimer.value < 1 ? 0.4 + 0.35 * Math.abs(Math.sin(ghostTimer.value * 12)) : 0.4;
    }
    return {
      opacity,
      transform: [{ translateY: playerY.value }, { rotate }],
    };
  });

  if (shape === 'triangle') {
    const half = size / 2;
    return (
      // shouldRasterizeIOS: the triangle is drawn with borders over a
      // transparent background, so its glow can't use a cached shadowPath and
      // iOS would re-render the shadow offscreen on every frame. Size is fixed
      // for the whole run and only translateY animates, so the raster cache
      // stays valid and the glow is unchanged. (The solid shapes below keep an
      // opaque background, which already gets the cheap shadowPath.)
      <Animated.View
        pointerEvents="none"
        shouldRasterizeIOS
        style={[
          styles.triangle,
          {
            left,
            top: groundY - size,
            borderLeftWidth: half,
            borderRightWidth: half,
            borderBottomWidth: size,
            borderBottomColor: color,
            shadowColor: glow,
          },
          animatedStyle,
        ]}
      />
    );
  }

  const borderRadius = shape === 'circle' ? size / 2 : 8;
  return (
    <Animated.View
      style={[
        styles.player,
        { width: size, height: size, left, top: groundY - size, backgroundColor: color, borderRadius, shadowColor: glow },
        animatedStyle,
      ]}
    />
  );
}

const NEON_SHADOW = {
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.9,
  shadowRadius: 12,
  elevation: 8,
} as const;

const styles = StyleSheet.create({
  player: {
    position: 'absolute',
    ...NEON_SHADOW,
  },
  triangle: {
    position: 'absolute',
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    ...NEON_SHADOW,
  },
});
