import React from 'react';
import { Text, StyleSheet } from 'react-native';

import { COLORS, TYPO } from '../constants/theme';

interface ScoreDisplayProps {
  score: number;
}

/** Big, bold, centered live score shown during gameplay. */
function ScoreDisplayComponent({ score }: ScoreDisplayProps): React.ReactElement {
  return <Text style={styles.score}>{score}</Text>;
}

export const ScoreDisplay = React.memo(ScoreDisplayComponent);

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
