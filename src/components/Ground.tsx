import React from 'react';
import { View, StyleSheet } from 'react-native';

import { COLORS } from '../constants/theme';

interface GroundProps {
  /** Y of the ground line. */
  groundY: number;
  /** Theme ground colour. */
  color?: string;
}

/** A single crisp line the player and obstacles run along. */
export function Ground({ groundY, color = COLORS.ground }: GroundProps): React.ReactElement {
  return <View style={[styles.line, { top: groundY, backgroundColor: color }]} pointerEvents="none" />;
}

const styles = StyleSheet.create({
  line: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
  },
});
