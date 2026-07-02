import React from 'react';

import { useGameStore } from '../store/gameStore';
import { ScoreDisplay } from './ScoreDisplay';

/**
 * Subscribes to just the `score` slice of the store and renders it. Isolating
 * the subscription here means the per-frame (~10 Hz) score updates only
 * re-render this tiny component, never the whole GameScreen.
 */
export function LiveScore(): React.ReactElement {
  const score = useGameStore((s) => s.score);
  return <ScoreDisplay score={score} />;
}
