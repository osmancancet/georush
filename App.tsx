import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';

import { COLORS } from './src/constants/theme';
import { useGameStore } from './src/store/gameStore';
import { AdManager } from './src/ads/AdManager';
import { sound } from './src/utils/sound';
import { setHapticsEnabled } from './src/utils/haptics';
import { leaderboard } from './src/utils/leaderboard';
import { MenuScreen } from './src/screens/MenuScreen';
import { GameScreen } from './src/screens/GameScreen';
import { GameOverScreen } from './src/screens/GameOverScreen';
import { ShopScreen } from './src/screens/ShopScreen';
import { AchievementsScreen } from './src/screens/AchievementsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

/**
 * Root of GeoRush. A tiny state machine driven by the zustand store decides
 * which screen is on stage. The ads SDK is initialized once on launch.
 */
export default function App(): React.ReactElement {
  const gameState = useGameStore((s) => s.gameState);
  const muted = useGameStore((s) => s.muted);
  const hapticsOff = useGameStore((s) => s.hapticsOff);
  const hasHydrated = useGameStore((s) => s.hasHydrated);

  useEffect(() => {
    sound.init();
  }, []);

  // Wait for hydration: highScore isn't real until the persisted store lands.
  useEffect(() => {
    if (!hasHydrated) return;
    (async () => {
      await leaderboard.init();
      // Self-heal. The board is "Best Score", so submitting is idempotent —
      // this one call carries every run played while signed out or offline,
      // which is why there's no outbox or retry queue anywhere in this app.
      leaderboard.submit(useGameStore.getState().highScore);
    })();
  }, [hasHydrated]);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    setHapticsEnabled(!hapticsOff);
  }, [hapticsOff]);

  useEffect(() => {
    // Ask for App Tracking Transparency permission BEFORE initializing ads, so any
    // tracking data collection happens only after the user's choice (Apple requires
    // the ATT prompt to appear since the ads SDK links the tracking framework).
    (async () => {
      try {
        await requestTrackingPermissionsAsync();
      } catch {
        // ATT is unavailable on Android / older iOS — ads still work (non-personalized).
      }
      AdManager.initialize();
    })();
    useGameStore.getState().ensureDailyMissions();
  }, []);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style="light" />
        {gameState === 'menu' && <MenuScreen />}
        {gameState === 'shop' && <ShopScreen />}
        {gameState === 'achievements' && <AchievementsScreen />}
        {gameState === 'settings' && <SettingsScreen />}
        {gameState === 'playing' && <GameScreen />}
        {gameState === 'gameover' && <GameOverScreen />}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
