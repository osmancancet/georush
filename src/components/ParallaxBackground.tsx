import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

interface Drifter {
  size: number;
  baseYRatio: number;
  duration: number;
  bob: number;
  color: string;
  rounded: boolean;
}

const DRIFTERS: Drifter[] = [
  { size: 120, baseYRatio: 0.18, duration: 16000, bob: 22, color: 'rgba(57,255,20,0.05)', rounded: false },
  { size: 70, baseYRatio: 0.34, duration: 11000, bob: 16, color: 'rgba(0,229,255,0.05)', rounded: true },
  { size: 160, baseYRatio: 0.5, duration: 21000, bob: 28, color: 'rgba(255,23,68,0.045)', rounded: false },
  { size: 90, baseYRatio: 0.64, duration: 14000, bob: 18, color: 'rgba(166,108,255,0.05)', rounded: true },
  { size: 110, baseYRatio: 0.26, duration: 18500, bob: 24, color: 'rgba(255,196,0,0.04)', rounded: false },
];

function Shape({ drifter, width, height }: { drifter: Drifter; width: number; height: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: drifter.duration, easing: Easing.linear }),
      -1,
      false,
    );
  }, [progress, drifter.duration]);

  const style = useAnimatedStyle(() => {
    const travel = width + drifter.size;
    const x = width - progress.value * travel;
    const y = drifter.baseYRatio * height + Math.sin(progress.value * Math.PI * 2) * drifter.bob;
    return { transform: [{ translateX: x }, { translateY: y }, { rotate: `${progress.value * 90}deg` }] };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.shape,
        {
          width: drifter.size,
          height: drifter.size,
          borderRadius: drifter.rounded ? drifter.size / 2 : 14,
          backgroundColor: drifter.color,
        },
        style,
      ]}
    />
  );
}

/** Slow-drifting faint geometric shapes — ambient depth behind gameplay. */
export function ParallaxBackground(): React.ReactElement {
  const { width, height } = useWindowDimensions();
  return (
    <Animated.View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {DRIFTERS.map((d, i) => (
        <Shape key={i} drifter={d} width={width} height={height} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shape: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
