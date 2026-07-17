import React from 'react';
import { StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { AnimatedNumber } from './AnimatedNumber';
import { COLORS, TYPO } from '../constants/theme';

interface LiveLevelProps {
  level: SharedValue<number>;
}

/** Small "LEVEL N" indicator under the score, driven straight from the engine. */
export function LiveLevel({ level }: LiveLevelProps): React.ReactElement {
  return <AnimatedNumber value={level} prefix="LEVEL " style={styles.level} />;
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
