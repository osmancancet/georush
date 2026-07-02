import React from 'react';
import { Text, StyleSheet } from 'react-native';

import { useGameStore } from '../store/gameStore';
import { COLORS, TYPO } from '../constants/theme';

/**
 * Small "LEVEL N" indicator under the score during gameplay. Subscribes only to
 * the `level` slice so it re-renders solely when the level actually changes.
 */
export function LiveLevel(): React.ReactElement {
  const level = useGameStore((s) => s.level);
  return <Text style={styles.level}>{`LEVEL ${level}`}</Text>;
}

const styles = StyleSheet.create({
  level: {
    position: 'absolute',
    top: 150,
    alignSelf: 'center',
    width: '100%',
    textAlign: 'center',
    color: COLORS.accent,
    fontSize: TYPO.body,
    fontWeight: '800',
    letterSpacing: 4,
  },
});
