import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { GAME_CONFIG } from '../constants/config';
import { POWERUP_CONFIG } from '../constants/powerups';
import { COLORS } from '../constants/theme';
import { THEMES, themeForLevel } from '../constants/themes';
import { getSkin } from '../constants/skins';
import { powerConfigFrom } from '../constants/upgrades';
import { useGameStore } from '../store/gameStore';
import { useGameEngine } from '../game/useGameEngine';
import { haptics } from '../utils/haptics';
import { sound } from '../utils/sound';
import type { GameLayout } from '../game/types';

import { ParallaxBackground } from '../components/ParallaxBackground';
import { Ground } from '../components/Ground';
import { Player } from '../components/Player';
import { PlayerTrail } from '../components/PlayerTrail';
import { ObstacleView } from '../components/ObstacleView';
import { CoinView } from '../components/CoinView';
import { PowerUpView } from '../components/PowerUpView';
import { ShieldRing } from '../components/ShieldRing';
import { SlowMoOverlay } from '../components/SlowMoOverlay';
import { PowerUpHud } from '../components/PowerUpHud';
import { LiveScore } from '../components/LiveScore';
import { LiveLevel } from '../components/LiveLevel';
import { CoinHud } from '../components/CoinHud';
import { ComboHud } from '../components/ComboHud';
import { LevelUpFlash } from '../components/LevelUpFlash';
import { ZoneFlash } from '../components/ZoneFlash';
import { DeathOverlay } from '../components/DeathOverlay';

/** ~ms the death shake/flash plays before switching to the Game Over screen. */
const DEATH_TRANSITION_MS = 480;

/**
 * Active gameplay. Owns the engine lifecycle and renders the world (parallax
 * background, trail, player, obstacles, coins, HUD, and death FX). No banner
 * ads here — banners live only on the Menu and Game Over screens.
 */
export function GameScreen(): React.ReactElement {
  const { width, height } = useWindowDimensions();
  const selectedSkinId = useGameStore((s) => s.selectedSkinId);
  const skin = useMemo(() => getSkin(selectedSkinId), [selectedSkinId]);
  // Re-renders only when the zone (not the level) changes.
  const themeIndex = useGameStore((s) => themeForLevel(s.level));
  const theme = THEMES[themeIndex];
  // Upgrade-derived power-up tuning, stable for the whole run.
  const upgrades = useGameStore((s) => s.upgrades);
  const powerConfig = useMemo(() => powerConfigFrom(upgrades), [upgrades]);

  const layout = useMemo<GameLayout>(
    () => ({
      width,
      height,
      groundY: height - GAME_CONFIG.GROUND_OFFSET,
      playerLeft: GAME_CONFIG.PLAYER_LEFT,
      playerSize: GAME_CONFIG.PLAYER_SIZE,
    }),
    [width, height],
  );

  // Guard so the death transition fires exactly once.
  const deathTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tracks the level we last played a "level up" cue for (reset each run).
  const levelRef = useRef(1);
  const handleScore = useCallback((score: number) => {
    const store = useGameStore.getState();
    store.setScore(score);
    if (store.level > levelRef.current) {
      levelRef.current = store.level;
      sound.play('levelup');
    }
  }, []);

  const handleCoin = useCallback((coins: number) => {
    useGameStore.getState().setRunCoins(coins);
    haptics.light();
    sound.play('coin');
  }, []);

  const handlePowerUp = useCallback((_type: number) => {
    useGameStore.getState().incPowerupsUsed();
    haptics.success();
    sound.play('powerup');
  }, []);

  const handleShieldBreak = useCallback(() => {
    haptics.medium();
    sound.play('shield');
  }, []);

  // Combo HUD state (updated only on near-miss / reset, never per frame).
  const [combo, setCombo] = useState(0);
  const [comboBonus, setComboBonus] = useState(0);
  const [comboTick, setComboTick] = useState(0);

  const handleNearMiss = useCallback((nextCombo: number, bonus: number) => {
    setCombo(nextCombo);
    setComboBonus(bonus);
    setComboTick((t) => t + 1);
    const store = useGameStore.getState();
    store.setRunCombo(nextCombo);
    store.incNearMisses();
    haptics.medium();
    sound.play('combo');
  }, []);

  const handleComboReset = useCallback(() => {
    setCombo(0);
  }, []);

  const handleDeath = useCallback((finalScore: number, coins: number) => {
    haptics.heavy();
    sound.play('death');
    if (deathTimer.current) return;
    deathTimer.current = setTimeout(() => {
      const store = useGameStore.getState();
      store.gameOver(finalScore, coins);
      store.recordRun(finalScore, coins);
    }, DEATH_TRANSITION_MS);
  }, []);

  const engine = useGameEngine({
    layout,
    powerConfig,
    onScore: handleScore,
    onCoin: handleCoin,
    onPowerUp: handlePowerUp,
    onShieldBreak: handleShieldBreak,
    onNearMiss: handleNearMiss,
    onComboReset: handleComboReset,
    onDeath: handleDeath,
  });

  useEffect(() => {
    levelRef.current = 1;
    engine.start();
    return () => {
      engine.stop();
      if (deathTimer.current) {
        clearTimeout(deathTimer.current);
        deathTimer.current = null;
      }
    };
  }, [engine]);

  const onJump = useCallback(() => {
    haptics.light();
    sound.play('jump');
    engine.jump();
  }, [engine]);

  const obstacleIndices = useMemo(
    () => Array.from({ length: GAME_CONFIG.OBSTACLE_POOL_SIZE }, (_, i) => i),
    [],
  );
  const coinIndices = useMemo(
    () => Array.from({ length: GAME_CONFIG.COIN_POOL_SIZE }, (_, i) => i),
    [],
  );
  const powerupIndices = useMemo(
    () => Array.from({ length: POWERUP_CONFIG.POOL_SIZE }, (_, i) => i),
    [],
  );

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: engine.shakeX.value }],
  }));

  return (
    <Pressable style={[styles.root, { backgroundColor: theme.background }]} onPressIn={onJump}>
      <Animated.View style={[styles.world, shakeStyle]}>
        <ParallaxBackground />
        <Ground groundY={layout.groundY} color={theme.ground} />

        {coinIndices.map((i) => (
          <CoinView key={`c${i}`} index={i} coins={engine.coins} />
        ))}

        {powerupIndices.map((i) => (
          <PowerUpView key={`p${i}`} index={i} powerups={engine.powerups} />
        ))}

        {obstacleIndices.map((i) => (
          <ObstacleView key={`o${i}`} index={i} obstacles={engine.obstacles} groundY={layout.groundY} />
        ))}

        <PlayerTrail
          trail={engine.trail}
          groundY={layout.groundY}
          left={layout.playerLeft}
          size={layout.playerSize}
          color={skin.glow}
          shape={skin.shape}
        />
        <Player
          playerY={engine.playerY}
          groundY={layout.groundY}
          left={layout.playerLeft}
          size={layout.playerSize}
          color={skin.color}
          glow={skin.glow}
          shape={skin.shape}
        />
        <ShieldRing
          playerY={engine.playerY}
          shieldActive={engine.shieldActive}
          groundY={layout.groundY}
          left={layout.playerLeft}
          size={layout.playerSize}
        />

        <View style={[styles.floor, { top: layout.groundY, backgroundColor: theme.floor }]} pointerEvents="none" />
      </Animated.View>

      <ZoneFlash themeIndex={themeIndex} name={theme.name} accent={theme.accent} />
      <SlowMoOverlay slowmoTimer={engine.slowmoTimer} />
      <LiveScore />
      <LiveLevel />
      <CoinHud coinPulse={engine.coinPulse} />
      <ComboHud combo={combo} bonus={comboBonus} tick={comboTick} />
      <PowerUpHud
        shieldActive={engine.shieldActive}
        magnetTimer={engine.magnetTimer}
        slowmoTimer={engine.slowmoTimer}
      />
      <LevelUpFlash />
      <DeathOverlay flashOpacity={engine.flashOpacity} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
  },
  world: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0C0C0C',
  },
});
