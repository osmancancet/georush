import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

interface PlayerProps {
  /** Vertical offset shared value (0 at rest, negative = airborne). */
  playerY: SharedValue<number>;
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
}

/** The square hero. Pure presentation — physics live in the engine. */
export function Player({ playerY, groundY, left, size, color, glow }: PlayerProps): React.ReactElement {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: playerY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.player,
        { width: size, height: size, left, top: groundY - size, backgroundColor: color, shadowColor: glow },
        animatedStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  player: {
    position: 'absolute',
    borderRadius: 6,
    // Neon glow
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 8,
  },
});
