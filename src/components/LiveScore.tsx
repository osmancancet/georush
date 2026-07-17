import React from 'react';
import { StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { AnimatedNumber } from './AnimatedNumber';
import { COLORS, TYPO } from '../constants/theme';

interface LiveScoreProps {
  score: SharedValue<number>;
}

/**
 * Big, bold, centered live score. Reads the engine's shared value straight off
 * the UI thread, so the score ticks without a single React render during a run.
 * (It used to subscribe to the store, which meant a React commit ~10x/sec —
 * and every commit stalls Reanimated's own commits. See AnimatedNumber.)
 */
export function LiveScore({ score }: LiveScoreProps): React.ReactElement {
  return <AnimatedNumber value={score} style={styles.score} />;
}

const styles = StyleSheet.create({
  score: {
    position: 'absolute',
    top: 72,
    alignSelf: 'center',
    width: '100%',
    textAlign: 'center',
    color: COLORS.text,
    fontSize: TYPO.score,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
