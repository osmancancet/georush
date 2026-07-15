import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { TRAIL_LENGTH } from '../game/useGameEngine';
import type { SkinShape } from '../constants/skins';

interface PlayerTrailProps {
  /** Ring buffer of recent player Y offsets (newest first). */
  trail: SharedValue<number[]>;
  groundY: number;
  left: number;
  size: number;
  /** Skin glow colour. */
  color: string;
  /** Equipped skin silhouette (echoes match the body shape). */
  shape: SkinShape;
}

interface GhostProps {
  index: number;
  trail: SharedValue<number[]>;
  top: number;
  left: number;
  size: number;
  color: string;
  shape: SkinShape;
}

/** A single fading echo of the player — same silhouette as the body. */
function Ghost({ index, trail, top, left, size, color, shape }: GhostProps): React.ReactElement {
  const rotate = shape === 'diamond' ? '45deg' : '0deg';
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: trail.value[index] ?? 0 }, { rotate }],
  }));
  const fade = 0.28 * (1 - index / TRAIL_LENGTH);
  const leftPos = left - (index + 1) * 7;

  if (shape === 'triangle') {
    const half = size / 2;
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.triangle,
          {
            left: leftPos,
            top,
            borderLeftWidth: half,
            borderRightWidth: half,
            borderBottomWidth: size,
            borderBottomColor: color,
            opacity: fade,
          },
          style,
        ]}
      />
    );
  }

  const radius = shape === 'circle' ? size / 2 : 6;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ghost,
        { width: size, height: size, left: leftPos, top, backgroundColor: color, borderRadius: radius, opacity: fade },
        style,
      ]}
    />
  );
}

/** Motion trail rendered behind the player — pure eye-candy, no gameplay effect. */
export function PlayerTrail({ trail, groundY, left, size, color, shape }: PlayerTrailProps): React.ReactElement {
  const ghosts = [];
  for (let i = TRAIL_LENGTH - 1; i >= 0; i -= 1) {
    ghosts.push(
      <Ghost key={i} index={i} trail={trail} top={groundY - size} left={left} size={size} color={color} shape={shape} />,
    );
  }
  return <>{ghosts}</>;
}

const styles = StyleSheet.create({
  ghost: {
    position: 'absolute',
  },
  triangle: {
    position: 'absolute',
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
