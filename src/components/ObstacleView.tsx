import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { OBSTACLE_SHAPE } from '../constants/config';
import { COLORS } from '../constants/theme';
import type { ObstacleData } from '../game/types';

interface ObstacleViewProps {
  /** Index of this slot inside the shared pool array. */
  index: number;
  /** The shared obstacle pool. */
  obstacles: SharedValue<ObstacleData[]>;
  /** Ground baseline Y (each obstacle's bottom edge sits here). */
  groundY: number;
}

/**
 * One pooled obstacle slot. A single container drives position/visibility from
 * the shared pool; it holds both a rectangle and a triangle child and toggles
 * the right one by opacity — so the shape can change on recycle without ever
 * unmounting/remounting a view. Everything animates on the UI thread.
 */
function ObstacleViewComponent({ index, obstacles, groundY }: ObstacleViewProps): React.ReactElement {
  const containerStyle = useAnimatedStyle(() => {
    const o = obstacles.value[index];
    // Scalar-only when idle so Reanimated's shallow bail-out applies — a fresh
    // `transform` array never compares equal and would push a native update
    // every frame for an off-screen slot. (rectStyle/triangleStyle below already
    // return scalars only, so they bail out on their own.)
    if (!o.active) return { opacity: 0 };
    return {
      opacity: 1,
      // elev lifts "flying" obstacles above the ground line.
      transform: [{ translateX: o.x }, { translateY: -(o.size + o.elev) }],
    };
  });

  const rectStyle = useAnimatedStyle(() => {
    const o = obstacles.value[index];
    return {
      width: o.size,
      height: o.size,
      opacity: o.type === OBSTACLE_SHAPE.RECTANGLE ? 1 : 0,
    };
  });

  const triangleStyle = useAnimatedStyle(() => {
    const o = obstacles.value[index];
    const half = o.size / 2;
    return {
      borderLeftWidth: half,
      borderRightWidth: half,
      borderBottomWidth: o.size,
      opacity: o.type === OBSTACLE_SHAPE.TRIANGLE ? 1 : 0,
    };
  });

  return (
    <Animated.View style={[styles.container, { top: groundY }, containerStyle]}>
      <Animated.View style={[styles.rectangle, rectStyle]} />
      {/* shouldRasterizeIOS: a shadow over a transparent background can't get a
          cached shadowPath (RCTViewComponentView sets shadowPath = nil), so iOS
          re-renders the glow offscreen on every redraw. Rasterizing caches it —
          the size only changes when the slot is recycled off-screen, while the
          per-frame translate reuses the cache. The glow stays pixel-identical. */}
      <Animated.View shouldRasterizeIOS style={[styles.triangle, triangleStyle]} />
    </Animated.View>
  );
}

export const ObstacleView = React.memo(ObstacleViewComponent);

const NEON_SHADOW = {
  shadowColor: COLORS.obstacle,
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.85,
  shadowRadius: 10,
  elevation: 8,
} as const;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
  },
  rectangle: {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundColor: COLORS.obstacle,
    borderRadius: 4,
    ...NEON_SHADOW,
  },
  triangle: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: COLORS.obstacle,
    ...NEON_SHADOW,
  },
});
