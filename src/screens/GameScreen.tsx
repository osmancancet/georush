import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { GAME_CONFIG } from '../constants/config';
import { POWERUP, POWERUP_CONFIG } from '../constants/powerups';
import { COLORS } from '../constants/theme';
import { themeForLevel, THEME_BACKGROUNDS, THEME_FLOORS } from '../constants/themes';
import { getSkin } from '../constants/skins';
import { powerConfigFrom } from '../constants/upgrades';
import { useGameStore } from '../store/gameStore';
import { useGameEngine } from '../game/useGameEngine';
import { haptics } from '../utils/haptics';
import { sound } from '../utils/sound';
import { leaderboard } from '../utils/leaderboard';
import type { GameLayout, RunStats } from '../game/types';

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
  // Nothing about the zone touches React any more. It used to commit once per
  // zone change, which I wrongly judged as harmless -- but a commit makes
  // Reanimated clone the shadow tree and pause its own commits, so the hitch
  // landed exactly when a new zone arrived. That is the moment players felt.
  // The zone colours are now derived from `engine.level` on the UI thread.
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

  // Every handler below is sound + haptics ONLY. Nothing here may touch the
  // store: a `set` during a run means a disk write (zustand persist writes on
  // every set) and a React commit (which makes Reanimated clone the shadow tree
  // and pause its own commits). All live values live in the engine's shared
  // values; progress is banked once, in handleDeath.
  const handleCoin = useCallback(() => {
    haptics.light();
    sound.play('coin');
  }, []);

  const handlePowerUp = useCallback((type: number) => {
    if (type === POWERUP.TRAP) {
      // Grabbing the trap must FEEL like a mistake — heavy thud, no reward cue.
      haptics.heavy();
      sound.play('death');
      return;
    }
    haptics.success();
    sound.play('powerup');
  }, []);

  const handleShieldBreak = useCallback(() => {
    haptics.medium();
    sound.play('shield');
  }, []);

  const handleNearMiss = useCallback(() => {
    haptics.medium();
    sound.play('combo');
  }, []);

  const handleLevelUp = useCallback(() => {
    sound.play('levelup');
  }, []);

  const handleDash = useCallback(() => {
    haptics.medium();
    sound.play('dash');
  }, []);

  const handleDeath = useCallback((stats: RunStats) => {
    haptics.heavy();
    sound.play('death');
    if (deathTimer.current) return;
    deathTimer.current = setTimeout(() => {
      useGameStore.getState().gameOver(stats);
      // Fire-and-forget, and deliberately AFTER gameOver: the store write is
      // what matters, and the leaderboard must never delay or break the death
      // transition. Best Score means a failed submit costs nothing — the next
      // launch resubmits highScore anyway.
      leaderboard.submit(stats.score);
    }, DEATH_TRANSITION_MS);
  }, []);

  const engine = useGameEngine({
    layout,
    powerConfig,
    onCoin: handleCoin,
    onPowerUp: handlePowerUp,
    onShieldBreak: handleShieldBreak,
    onNearMiss: handleNearMiss,
    onLevelUp: handleLevelUp,
    onDash: handleDash,
    onDeath: handleDeath,
  });

  const backgroundStyle = useAnimatedStyle(() => ({
    backgroundColor: THEME_BACKGROUNDS[themeForLevel(engine.level.value)],
  }));
  const floorStyle = useAnimatedStyle(() => ({
    backgroundColor: THEME_FLOORS[themeForLevel(engine.level.value)],
  }));

  useEffect(() => {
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
    <Pressable style={styles.root} onPressIn={onJump}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, backgroundStyle]} />
      <Animated.View style={[styles.world, shakeStyle]}>
        <ParallaxBackground />
        <Ground groundY={layout.groundY} level={engine.level} />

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
        {/* The shield aura renders UNDER the player: it's a slightly larger
            filled silhouette, and the body covering its centre is what turns
            it into an outline in the player's own shape. */}
        <ShieldRing
          playerY={engine.playerY}
          shieldActive={engine.shieldActive}
          groundY={layout.groundY}
          left={layout.playerLeft}
          size={layout.playerSize}
          shape={skin.shape}
        />
        <Player
          playerY={engine.playerY}
          ghostTimer={engine.ghostTimer}
          groundY={layout.groundY}
          left={layout.playerLeft}
          size={layout.playerSize}
          color={skin.color}
          glow={skin.glow}
          shape={skin.shape}
        />

        <Animated.View style={[styles.floor, { top: layout.groundY }, floorStyle]} pointerEvents="none" />
      </Animated.View>

      <ZoneFlash level={engine.level} />
      <SlowMoOverlay slowmoTimer={engine.slowmoTimer} />
      <LiveScore score={engine.score} />
      <LiveLevel level={engine.level} />
      <CoinHud runCoins={engine.runCoins} coinPulse={engine.coinPulse} />
      <ComboHud combo={engine.combo} bonus={engine.comboBonus} tick={engine.comboTick} />
      <PowerUpHud
        shieldActive={engine.shieldActive}
        magnetTimer={engine.magnetTimer}
        slowmoTimer={engine.slowmoTimer}
        doubleTimer={engine.doubleTimer}
        ghostTimer={engine.ghostTimer}
        powerConfig={powerConfig}
      />
      <LevelUpFlash level={engine.level} />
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
