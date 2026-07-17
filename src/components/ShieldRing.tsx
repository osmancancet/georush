import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { POWERUP_DEFS, POWERUP } from '../constants/powerups';
import type { SkinShape } from '../constants/skins';

interface ShieldRingProps {
  playerY: SharedValue<number>;
  /** 1 while a shield is held. */
  shieldActive: SharedValue<number>;
  groundY: number;
  left: number;
  size: number;
  /** Equipped skin silhouette — the aura matches it. */
  shape: SkinShape;
}

const SHIELD_COLOR = POWERUP_DEFS[POWERUP.SHIELD].color;
const PAD = 7;

/**
 * The shield indicator: a slightly larger cyan silhouette of the player's own
 * shape, rendered UNDER the player. The body covers the centre, so what shows
 * is a PAD-wide margin — an outline in the player's silhouette.
 *
 * Why filled-underneath instead of a border ring: a border ring can't be a
 * triangle (border-trick triangles are filled; there's no way to punch a hole),
 * and the user's complaint was exactly that a triangle skin got a square frame.
 * One filled-aura pattern covers all four shapes identically.
 */
export function ShieldRing({ playerY, shieldActive, groundY, left, size, shape }: ShieldRingProps): React.ReactElement {
  // The rotate must live INSIDE the animated style: a `transform` returned by
  // useAnimatedStyle replaces any static-style transform, so a static rotate
  // would vanish the moment the shield became visible.
  const isDiamond = shape === 'diamond';
  const style = useAnimatedStyle(() => {
    // Scalar-only while no shield is held — which is most of a run — so
    // Reanimated bails out instead of pushing a native update every frame.
    if (shieldActive.value <= 0) return { opacity: 0 };
    return {
      opacity: 1,
      transform: isDiamond
        ? [{ translateY: playerY.value }, { rotate: '45deg' }]
        : [{ translateY: playerY.value }],
    };
  });

  if (shape === 'triangle') {
    const half = size / 2 + PAD;
    return (
      // shouldRasterizeIOS: border-drawn shapes over a transparent background
      // can't get a cached shadowPath, so the glow would re-render offscreen
      // every frame. Size is fixed; only translateY animates.
      <Animated.View
        pointerEvents="none"
        shouldRasterizeIOS
        style={[
          styles.triangle,
          {
            left: left - PAD,
            top: groundY - size - PAD - PAD / 2,
            borderLeftWidth: half,
            borderRightWidth: half,
            borderBottomWidth: size + PAD * 1.5,
          },
          style,
        ]}
      />
    );
  }

  const auraSize = size + PAD * 2;
  const borderRadius = shape === 'circle' ? auraSize / 2 : 8 + PAD;

  return (
    <Animated.View
      pointerEvents="none"
      shouldRasterizeIOS
      style={[
        styles.aura,
        {
          width: auraSize,
          height: auraSize,
          borderRadius,
          left: left - PAD,
          top: groundY - size - PAD,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  aura: {
    position: 'absolute',
    backgroundColor: SHIELD_COLOR,
    shadowColor: SHIELD_COLOR,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 6,
  },
  triangle: {
    position: 'absolute',
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: SHIELD_COLOR,
    shadowColor: SHIELD_COLOR,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 6,
  },
});
