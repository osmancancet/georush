import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { POWERUP_CONFIG, POWERUP_DEFS } from '../constants/powerups';
import type { PowerUpData } from '../game/types';

interface PowerUpViewProps {
  index: number;
  powerups: SharedValue<PowerUpData[]>;
}

/**
 * One pooled power-up orb. Colour encodes the type (cyan = shield, gold =
 * magnet, violet = slow-mo); the active effect is spelled out in the HUD.
 */
function PowerUpViewComponent({ index, powerups }: PowerUpViewProps): React.ReactElement {
  const style = useAnimatedStyle(() => {
    const p = powerups.value[index];
    // Scalar-only while idle so Reanimated's shallow bail-out applies; orbs are
    // rare, so these slots sit inactive nearly all the time. (Colour lives in
    // here rather than a static style because `type` is only known on the UI
    // thread — it changes when a slot is recycled.)
    if (!p.active) return { opacity: 0 };
    const r = POWERUP_CONFIG.RADIUS;
    const def = POWERUP_DEFS[p.type] ?? POWERUP_DEFS[0];
    return {
      opacity: 1,
      backgroundColor: def.color,
      shadowColor: def.glow,
      transform: [{ translateX: p.x - r }, { translateY: p.y - r }],
    };
  });

  // The core colour is type-driven too: good orbs have a bright core, the trap
  // a near-black one — the "hollow centre" is what reads as *bad* at speed.
  // Animated (not static) because pooled slots change type when recycled.
  const innerStyle = useAnimatedStyle(() => {
    const p = powerups.value[index];
    if (!p.active) return { opacity: 0 };
    const def = POWERUP_DEFS[p.type] ?? POWERUP_DEFS[0];
    return { opacity: 1, backgroundColor: def.inner };
  });

  return (
    <Animated.View style={[styles.orb, style]}>
      <Animated.View style={[styles.inner, innerStyle]} />
    </Animated.View>
  );
}

export const PowerUpView = React.memo(PowerUpViewComponent);

const R = POWERUP_CONFIG.RADIUS;

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: R * 2,
    height: R * 2,
    borderRadius: R,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 14,
    elevation: 8,
  },
  inner: {
    width: R * 0.7,
    height: R * 0.7,
    borderRadius: R * 0.35,
  },
});
