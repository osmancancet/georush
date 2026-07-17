import { useCallback, useMemo } from 'react';
import {
  useSharedValue,
  useFrameCallback,
  runOnJS,
  runOnUI,
  withTiming,
  withSequence,
  type SharedValue,
  type FrameInfo,
} from 'react-native-reanimated';

import { GAME_CONFIG, MAX_FRAME_DT, OBSTACLE_SHAPE, COMBO_CONFIG } from '../constants/config';
import { POWERUP, POWERUP_CONFIG, GOOD_POWERUP_COUNT } from '../constants/powerups';
import type { PowerConfig } from '../constants/upgrades';
import type { GameLayout, ObstacleData, CoinData, PowerUpData, RunStats } from './types';

/** Player motion-trail tuning. */
export const TRAIL_LENGTH = 6;
const TRAIL_STRIDE = 2; // sample the player Y every N frames

export interface GameEngine {
  playerY: SharedValue<number>;
  obstacles: SharedValue<ObstacleData[]>;
  coins: SharedValue<CoinData[]>;
  powerups: SharedValue<PowerUpData[]>;
  trail: SharedValue<number[]>;
  shakeX: SharedValue<number>;
  flashOpacity: SharedValue<number>;
  coinPulse: SharedValue<number>;
  /** 1 while a shield is held, 0 otherwise. */
  shieldActive: SharedValue<number>;
  /** Seconds of magnet remaining. */
  magnetTimer: SharedValue<number>;
  /** Seconds of slow-mo remaining. */
  slowmoTimer: SharedValue<number>;
  /** Seconds of double-score remaining. */
  doubleTimer: SharedValue<number>;
  /** Seconds of ghost (phase through obstacles) remaining. */
  ghostTimer: SharedValue<number>;
  /** Current near-miss combo count (0 when inactive). */
  combo: SharedValue<number>;
  /** Live run score. Read by the HUD on the UI thread — never mirrored into
   *  React state, because a commit per update is what caused the stutter. */
  score: SharedValue<number>;
  /** Live coin count for this run. */
  runCoins: SharedValue<number>;
  /** Current level, derived from score. */
  level: SharedValue<number>;
  /** Coins awarded by the most recent near-miss. */
  comboBonus: SharedValue<number>;
  /** Increments on every near-miss so the HUD can replay its pop animation. */
  comboTick: SharedValue<number>;
  jump: () => void;
  start: () => void;
  stop: () => void;
}

interface GameEngineOptions {
  layout: GameLayout;
  /** Upgrade-derived power-up tuning (stable per run). */
  powerConfig: PowerConfig;
  /** Fired on coin pickup — for sound/haptics only. The count itself is read
   *  from the `runCoins` shared value, so this must never touch the store. */
  onCoin: () => void;
  /** Fired on power-up pickup with its numeric type (JS thread). */
  onPowerUp: (type: number) => void;
  /** Fired when a shield absorbs a hit instead of dying (JS thread). */
  onShieldBreak: () => void;
  /** Fired on a near-miss (JS thread) — for sound/haptics only. */
  onNearMiss: () => void;
  /** Fired once per level gain (JS thread) — for the level-up cue. */
  onLevelUp: () => void;
  /** Fired when the player dashes (JS thread) — for sound/haptics only. */
  onDash: () => void;
  /** The single JS crossing that matters: everything the run needs to persist,
   *  delivered once, at death. */
  onDeath: (stats: RunStats) => void;
}

function createObstaclePool(width: number): ObstacleData[] {
  const pool: ObstacleData[] = [];
  for (let i = 0; i < GAME_CONFIG.OBSTACLE_POOL_SIZE; i += 1) {
    pool.push({
      x: width + 200,
      size: GAME_CONFIG.OBSTACLE_MIN_SIZE,
      type: OBSTACLE_SHAPE.RECTANGLE,
      elev: 0,
      active: false,
      scored: false,
      minClearance: 1e9,
    });
  }
  return pool;
}

function createCoinPool(width: number): CoinData[] {
  const pool: CoinData[] = [];
  for (let i = 0; i < GAME_CONFIG.COIN_POOL_SIZE; i += 1) pool.push({ x: width + 300, y: 0, active: false });
  return pool;
}

function createPowerUpPool(width: number): PowerUpData[] {
  const pool: PowerUpData[] = [];
  for (let i = 0; i < POWERUP_CONFIG.POOL_SIZE; i += 1) {
    pool.push({ x: width + 400, y: 0, type: POWERUP.SHIELD, active: false });
  }
  return pool;
}

/**
 * The heart of GeoRush: one Reanimated frame callback running entirely on the
 * UI thread — player physics, obstacles, collectible coins, power-ups (shield /
 * magnet / slow-mo), the level ramp, the motion trail, and death FX — all at
 * 60 FPS. It only crosses to JS for throttled score, pickups, and death.
 */
export function useGameEngine({
  layout,
  powerConfig,
  onCoin,
  onPowerUp,
  onShieldBreak,
  onNearMiss,
  onLevelUp,
  onDash,
  onDeath,
}: GameEngineOptions): GameEngine {
  const { width, groundY, playerLeft, playerSize } = layout;

  const playerY = useSharedValue(0);
  const velocityY = useSharedValue(0);
  // useSharedValue only reads its argument on the first render, so building the
  // pools inline allocated 23 objects on every render and threw them all away.
  const initialObstacles = useMemo(() => createObstaclePool(width), [width]);
  const initialCoins = useMemo(() => createCoinPool(width), [width]);
  const initialPowerUps = useMemo(() => createPowerUpPool(width), [width]);
  const obstacles = useSharedValue<ObstacleData[]>(initialObstacles);
  const coins = useSharedValue<CoinData[]>(initialCoins);
  const powerups = useSharedValue<PowerUpData[]>(initialPowerUps);
  const trail = useSharedValue<number[]>(new Array(TRAIL_LENGTH).fill(0));
  const speed = useSharedValue<number>(GAME_CONFIG.BASE_SPEED);
  const score = useSharedValue(0);
  const runCoins = useSharedValue(0);
  const distanceToNextSpawn = useSharedValue<number>(GAME_CONFIG.SPAWN_INITIAL_GAP);
  const distanceToNextCoin = useSharedValue<number>(GAME_CONFIG.COIN_MIN_GAP);
  const distanceToNextPowerUp = useSharedValue<number>(POWERUP_CONFIG.INITIAL_GAP);
  /** Jumps performed since the player last touched the ground (for double jump). */
  const jumpsUsed = useSharedValue(0);
  /** 1 once a dash has been spent this airtime; cleared on landing. */
  const dashUsed = useSharedValue(0);
  /** Elevation to give the next obstacle that spawns (0 = ground, >0 = flying). */
  const nextElev = useSharedValue(0);
  /** How many tight chain followers are still due to spawn (1 = pair partner,
   *  2 = triple). Followers are grounded, size-clamped, and the spawn after the
   *  last one is forced back to a normal gap so chains can never merge. */
  const chainPending = useSharedValue(0);
  const running = useSharedValue(false);
  const trailTick = useSharedValue(0);

  const shakeX = useSharedValue(0);
  const flashOpacity = useSharedValue(0);
  const coinPulse = useSharedValue(0);
  const shieldActive = useSharedValue(0);
  const magnetTimer = useSharedValue(0);
  const slowmoTimer = useSharedValue(0);
  const doubleTimer = useSharedValue(0);
  const ghostTimer = useSharedValue(0);
  const combo = useSharedValue(0);
  const comboTimer = useSharedValue(0);
  const level = useSharedValue(1);
  const comboBonus = useSharedValue(0);
  const comboTick = useSharedValue(0);
  // Run aggregates, banked into the store once at death instead of on every event.
  const maxCombo = useSharedValue(0);
  const nearMissCount = useSharedValue(0);
  const powerupsUsedCount = useSharedValue(0);

  // Memoized so its identity is stable across renders. Without this the worklets
  // plugin builds a fresh closure on every render, useFrameCallback's
  // `useEffect([callback])` tears the loop down and re-registers it, and the
  // re-registered callback reports `timeSincePreviousFrame: null` — so the next
  // frame integrates at the 16.67ms fallback below and the world visibly jerks.
  const frameCallback = useCallback((info: FrameInfo) => {
    'worklet';
    if (!running.value) return;

    const rawDt = (info.timeSincePreviousFrame ?? 16.67) / 1000;
    const dt = rawDt > MAX_FRAME_DT ? MAX_FRAME_DT : rawDt;

    // --- Score + difficulty (real time) --------------------------------------
    const scoreScale = doubleTimer.value > 0 ? POWERUP_CONFIG.DOUBLE_FACTOR : 1;
    score.value += GAME_CONFIG.SCORE_PER_SECOND * dt * scoreScale;
    const currentSpeed = Math.min(
      GAME_CONFIG.BASE_SPEED + score.value * GAME_CONFIG.SPEED_PER_SCORE,
      GAME_CONFIG.MAX_SPEED,
    );
    speed.value = currentSpeed;

    // --- Power-up timers + slow-mo factor ------------------------------------
    if (magnetTimer.value > 0) magnetTimer.value = Math.max(0, magnetTimer.value - dt);
    if (slowmoTimer.value > 0) slowmoTimer.value = Math.max(0, slowmoTimer.value - dt);
    if (doubleTimer.value > 0) doubleTimer.value = Math.max(0, doubleTimer.value - dt);
    if (ghostTimer.value > 0) ghostTimer.value = Math.max(0, ghostTimer.value - dt);
    const slow = slowmoTimer.value > 0 ? POWERUP_CONFIG.SLOWMO_FACTOR : 1;
    const moveStep = currentSpeed * dt * slow; // world movement (slowed by slow-mo)

    // --- Player physics ------------------------------------------------------
    velocityY.value += GAME_CONFIG.GRAVITY * dt;
    playerY.value += velocityY.value * dt;
    if (playerY.value > 0) {
      playerY.value = 0;
      velocityY.value = 0;
      jumpsUsed.value = 0; // grounded again — refresh the (double) jump
      dashUsed.value = 0; // and the dash
    }
    const playerCx = playerLeft + playerSize / 2;
    const playerCy = groundY - playerSize / 2 + playerY.value;

    // --- Motion trail --------------------------------------------------------
    trailTick.value += 1;
    if (trailTick.value >= TRAIL_STRIDE) {
      trailTick.value = 0;
      const t = trail.value;
      for (let i = t.length - 1; i > 0; i -= 1) t[i] = t[i - 1];
      t[0] = playerY.value;
      trail.value = t.slice();
    }

    // --- Level-driven difficulty ---------------------------------------------
    const currentLevel = Math.min(
      Math.floor(score.value / GAME_CONFIG.SCORE_PER_LEVEL) + 1,
      GAME_CONFIG.MAX_LEVEL,
    );
    // Only write on an actual change: the HUD and the zone/theme watcher react
    // to this shared value, and a level gain is also the level-up cue's trigger.
    if (currentLevel !== level.value) {
      const gained = currentLevel > level.value;
      level.value = currentLevel;
      if (gained) runOnJS(onLevelUp)();
    }
    const tighten = (currentLevel - 1) * GAME_CONFIG.GAP_TIGHTEN_PER_LEVEL;
    const minGap = Math.max(GAME_CONFIG.SPAWN_MIN_GAP - tighten, GAME_CONFIG.MIN_GAP_FLOOR);
    const maxGap = Math.max(GAME_CONFIG.SPAWN_MAX_GAP - tighten, minGap + GAME_CONFIG.GAP_SPREAD);
    const maxSize = Math.min(
      GAME_CONFIG.OBSTACLE_MAX_SIZE + (currentLevel - 1) * GAME_CONFIG.SIZE_GROWTH_PER_LEVEL,
      GAME_CONFIG.OBSTACLE_SIZE_CEILING,
    );

    // --- Obstacles: move + spawn ---------------------------------------------
    const pool = obstacles.value;
    for (let i = 0; i < pool.length; i += 1) {
      const o = pool[i];
      if (!o.active) continue;
      o.x -= moveStep;
      if (o.x < -o.size) o.active = false;
    }
    distanceToNextSpawn.value -= moveStep;
    if (distanceToNextSpawn.value <= 0) {
      // Is the obstacle being placed a tight chain follower? Followers are
      // size-clamped so a triple's worst-case span (82 + 2×56 + 2×165 = 524px)
      // stays under the 569px single-jump reach at MAX_SPEED — always
      // clearable, brutal to time.
      const isChainFollower = chainPending.value > 0;
      const memberMaxSize = isChainFollower
        ? Math.min(maxSize, GAME_CONFIG.CHAIN_MEMBER_MAX_SIZE)
        : maxSize;
      for (let i = 0; i < pool.length; i += 1) {
        if (!pool[i].active) {
          pool[i].size = GAME_CONFIG.OBSTACLE_MIN_SIZE + Math.random() * (memberMaxSize - GAME_CONFIG.OBSTACLE_MIN_SIZE);
          pool[i].type = Math.random() < 0.5 ? OBSTACLE_SHAPE.RECTANGLE : OBSTACLE_SHAPE.TRIANGLE;
          pool[i].elev = nextElev.value;
          pool[i].x = width + pool[i].size;
          pool[i].active = true;
          pool[i].scored = false;
          pool[i].minClearance = 1e9;
          break;
        }
      }
      // Decide the *next* obstacle now so we can guarantee a flying one always
      // gets a large lead gap (long enough for a jump to land first — fairness).
      if (isChainFollower) {
        chainPending.value -= 1;
        if (chainPending.value > 0) {
          // Mid-triple: one more grounded follower, still tight.
          nextElev.value = 0;
          distanceToNextSpawn.value = GAME_CONFIG.PAIR_GAP;
        } else {
          // Chain complete. Force a normal spawn so chains can never merge
          // into a wall of obstacles.
          const nextFlying = Math.random() < GAME_CONFIG.FLYING_CHANCE;
          nextElev.value = nextFlying ? GAME_CONFIG.FLYING_ELEV : 0;
          distanceToNextSpawn.value = nextFlying
            ? GAME_CONFIG.FLYING_LEAD_GAP + Math.random() * GAME_CONFIG.FLYING_LEAD_SPREAD
            : minGap + Math.random() * (maxGap - minGap);
        }
      } else {
        // Flying frequency and tight chains are the two difficulty axes with
        // headroom left; speed and gaps both cap out inside the first 30s.
        const flyingChance = Math.min(
          GAME_CONFIG.FLYING_CHANCE + (currentLevel - 1) * GAME_CONFIG.FLYING_CHANCE_PER_LEVEL,
          GAME_CONFIG.FLYING_CHANCE_MAX,
        );
        const nextFlying = Math.random() < flyingChance;
        nextElev.value = nextFlying ? GAME_CONFIG.FLYING_ELEV : 0;
        if (nextFlying) {
          distanceToNextSpawn.value = GAME_CONFIG.FLYING_LEAD_GAP + Math.random() * GAME_CONFIG.FLYING_LEAD_SPREAD;
        } else {
          // A grounded obstacle may start a tight chain: a pair from
          // PAIR_START_LEVEL, and deeper in, sometimes a triple.
          const chainChance =
            currentLevel > GAME_CONFIG.PAIR_START_LEVEL
              ? Math.min((currentLevel - GAME_CONFIG.PAIR_START_LEVEL) * GAME_CONFIG.PAIR_CHANCE_PER_LEVEL, GAME_CONFIG.PAIR_CHANCE_MAX)
              : 0;
          if (Math.random() < chainChance) {
            const tripleChance =
              currentLevel >= GAME_CONFIG.TRIPLE_START_LEVEL
                ? Math.min(
                    (currentLevel - GAME_CONFIG.TRIPLE_START_LEVEL) * GAME_CONFIG.TRIPLE_CHANCE_PER_LEVEL,
                    GAME_CONFIG.TRIPLE_CHANCE_MAX,
                  )
                : 0;
            chainPending.value = Math.random() < tripleChance ? 2 : 1;
            distanceToNextSpawn.value = GAME_CONFIG.PAIR_GAP;
          } else {
            distanceToNextSpawn.value = minGap + Math.random() * (maxGap - minGap);
          }
        }
      }
    }

    // --- Coins: move + spawn -------------------------------------------------
    const coinPool = coins.value;
    for (let i = 0; i < coinPool.length; i += 1) {
      if (coinPool[i].active) {
        coinPool[i].x -= moveStep;
        if (coinPool[i].x < -GAME_CONFIG.COIN_RADIUS) coinPool[i].active = false;
      }
    }
    distanceToNextCoin.value -= moveStep;
    if (distanceToNextCoin.value <= 0) {
      const rowY =
        groundY -
        (GAME_CONFIG.COIN_LOW_HEIGHT + Math.random() * (GAME_CONFIG.COIN_HIGH_HEIGHT - GAME_CONFIG.COIN_LOW_HEIGHT));
      let placed = 0;
      for (let i = 0; i < coinPool.length && placed < GAME_CONFIG.COIN_CLUSTER_SIZE; i += 1) {
        if (!coinPool[i].active) {
          coinPool[i].x = width + GAME_CONFIG.COIN_RADIUS + placed * GAME_CONFIG.COIN_SPACING;
          coinPool[i].y = rowY;
          coinPool[i].active = true;
          placed += 1;
        }
      }
      distanceToNextCoin.value =
        GAME_CONFIG.COIN_MIN_GAP + Math.random() * (GAME_CONFIG.COIN_MAX_GAP - GAME_CONFIG.COIN_MIN_GAP);
    }

    // --- Power-ups: move + spawn ---------------------------------------------
    const puPool = powerups.value;
    for (let i = 0; i < puPool.length; i += 1) {
      if (puPool[i].active) {
        puPool[i].x -= moveStep;
        if (puPool[i].x < -POWERUP_CONFIG.RADIUS) puPool[i].active = false;
      }
    }
    distanceToNextPowerUp.value -= moveStep;
    if (distanceToNextPowerUp.value <= 0) {
      // Trap odds ramp with level; the rest of the roll is uniform over the
      // beneficial types only (TRAP is deliberately the last index).
      const trapChance =
        currentLevel >= POWERUP_CONFIG.TRAP_START_LEVEL
          ? Math.min(
              POWERUP_CONFIG.TRAP_CHANCE_BASE +
                (currentLevel - POWERUP_CONFIG.TRAP_START_LEVEL) * POWERUP_CONFIG.TRAP_CHANCE_PER_LEVEL,
              POWERUP_CONFIG.TRAP_CHANCE_MAX,
            )
          : 0;
      for (let i = 0; i < puPool.length; i += 1) {
        if (!puPool[i].active) {
          puPool[i].type =
            Math.random() < trapChance ? POWERUP.TRAP : Math.floor(Math.random() * GOOD_POWERUP_COUNT);
          puPool[i].y =
            groundY - (POWERUP_CONFIG.HEIGHT_MIN + Math.random() * (POWERUP_CONFIG.HEIGHT_MAX - POWERUP_CONFIG.HEIGHT_MIN));
          puPool[i].x = width + POWERUP_CONFIG.RADIUS;
          puPool[i].active = true;
          break;
        }
      }
      // Late-game drought: without it, maxed Lucky floors the gap scale at
      // 0.34 (an orb ~every second at MAX_SPEED) and the defensive orbs chain
      // into near-permanent invulnerability — the game played itself. Upgrades
      // are never nerfed; the world just stops raining orbs deep in a run.
      const drought =
        currentLevel > GAME_CONFIG.POWERUP_DROUGHT_START_LEVEL
          ? Math.min(
              1 + (currentLevel - GAME_CONFIG.POWERUP_DROUGHT_START_LEVEL) * GAME_CONFIG.POWERUP_DROUGHT_PER_LEVEL,
              GAME_CONFIG.POWERUP_DROUGHT_MAX,
            )
          : 1;
      distanceToNextPowerUp.value =
        (POWERUP_CONFIG.MIN_GAP + Math.random() * (POWERUP_CONFIG.MAX_GAP - POWERUP_CONFIG.MIN_GAP)) *
        powerConfig.powerupGapScale *
        drought;
    }

    // --- Magnet: pull nearby coins toward the player -------------------------
    if (magnetTimer.value > 0) {
      const rangeSq = POWERUP_CONFIG.MAGNET_RANGE * POWERUP_CONFIG.MAGNET_RANGE;
      for (let i = 0; i < coinPool.length; i += 1) {
        const c = coinPool[i];
        if (!c.active) continue;
        const dx = playerCx - c.x;
        const dy = playerCy - c.y;
        if (dx * dx + dy * dy <= rangeSq) {
          c.x += dx * POWERUP_CONFIG.MAGNET_PULL;
          c.y += dy * POWERUP_CONFIG.MAGNET_PULL;
        }
      }
    }

    // --- Collect coins -------------------------------------------------------
    const coinReach = playerSize / 2 + GAME_CONFIG.COIN_RADIUS + GAME_CONFIG.COIN_PICKUP_PADDING;
    const coinReachSq = coinReach * coinReach;
    let collected = false;
    for (let i = 0; i < coinPool.length; i += 1) {
      const c = coinPool[i];
      if (!c.active) continue;
      const dx = c.x - playerCx;
      const dy = c.y - playerCy;
      if (dx * dx + dy * dy <= coinReachSq) {
        c.active = false;
        runCoins.value += powerConfig.coinMultiplier; // Fortune upgrade: coins worth more
        collected = true;
      }
    }
    if (collected) {
      coinPulse.value = withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 220 }));
      // Sound/haptics only — the HUD reads runCoins straight off this thread.
      runOnJS(onCoin)();
    }

    // --- Collect power-ups ---------------------------------------------------
    const puReach = playerSize / 2 + POWERUP_CONFIG.RADIUS + POWERUP_CONFIG.PICKUP_PADDING;
    const puReachSq = puReach * puReach;
    for (let i = 0; i < puPool.length; i += 1) {
      const p = puPool[i];
      if (!p.active) continue;
      const dx = p.x - playerCx;
      const dy = p.y - playerCy;
      if (dx * dx + dy * dy <= puReachSq) {
        p.active = false;
        if (p.type === POWERUP.TRAP) {
          // The one you shouldn't have grabbed: every active defence dies at
          // once, some coins go with it, and the screen rattles. Not counted
          // as a power-up used — it's a punishment, not a pickup.
          shieldActive.value = 0;
          magnetTimer.value = 0;
          slowmoTimer.value = 0;
          doubleTimer.value = 0;
          ghostTimer.value = 0;
          runCoins.value = Math.max(0, runCoins.value - POWERUP_CONFIG.TRAP_COIN_PENALTY);
          shakeX.value = withSequence(
            withTiming(7, { duration: 40 }),
            withTiming(-6, { duration: 40 }),
            withTiming(4, { duration: 40 }),
            withTiming(0, { duration: 40 }),
          );
        } else {
          if (p.type === POWERUP.SHIELD) shieldActive.value = powerConfig.shieldCharges;
          else if (p.type === POWERUP.MAGNET) magnetTimer.value = powerConfig.magnetSeconds;
          else if (p.type === POWERUP.SLOWMO) slowmoTimer.value = powerConfig.slowmoSeconds;
          else if (p.type === POWERUP.DOUBLE) doubleTimer.value = powerConfig.doubleSeconds;
          else if (p.type === POWERUP.GHOST) ghostTimer.value = powerConfig.ghostSeconds;
          powerupsUsedCount.value += 1; // banked into the store at death
        }
        runOnJS(onPowerUp)(p.type);
      }
    }

    // --- Collision (AABB) with shield absorb ---------------------------------
    const pad = GAME_CONFIG.COLLISION_PADDING;
    const playerHeight = -playerY.value; // player's bottom edge above the ground
    const playerTop = playerHeight + playerSize;
    const px0 = playerLeft + pad;
    const px1 = playerLeft + playerSize - pad;
    let hitIndex = -1;
    // Ghost phases straight through: skip the scan entirely rather than resolve
    // and discard a hit, so near-miss scoring below still runs normally.
    for (let i = 0; ghostTimer.value <= 0 && i < pool.length; i += 1) {
      const o = pool[i];
      if (!o.active) continue;
      // Vertical band overlap: works for both ground (elev 0) and flying obstacles.
      const overlapX = px1 > o.x + pad && px0 < o.x + o.size - pad;
      const overlapY = playerHeight < o.elev + o.size - pad && playerTop > o.elev + pad;
      if (overlapX && overlapY) {
        hitIndex = i;
        break;
      }
    }

    // --- Near-miss combo: reward tight clears --------------------------------
    if (comboTimer.value > 0) {
      comboTimer.value -= dt;
      if (comboTimer.value <= 0) {
        comboTimer.value = 0;
        if (combo.value > 0) {
          // The HUD watches `combo` directly, so an expiry needs no JS crossing.
          combo.value = 0;
        }
      }
    }
    for (let i = 0; i < pool.length; i += 1) {
      const o = pool[i];
      if (!o.active || o.elev !== 0) continue; // near-miss combos only for ground obstacles
      if (px1 > o.x && px0 < o.x + o.size) {
        const clearance = playerHeight - o.size; // player-bottom above obstacle-top
        if (clearance < o.minClearance) o.minClearance = clearance;
      }
      if (!o.scored && o.x + o.size < playerLeft) {
        o.scored = true;
        if (o.minClearance >= 0 && o.minClearance <= COMBO_CONFIG.NEAR_MISS_BAND) {
          combo.value += 1;
          comboTimer.value = COMBO_CONFIG.WINDOW;
          const bonus = combo.value < COMBO_CONFIG.COIN_CAP ? combo.value : COMBO_CONFIG.COIN_CAP;
          runCoins.value += bonus;
          comboBonus.value = bonus;
          comboTick.value += 1; // drives the HUD pop, no React state involved
          if (combo.value > maxCombo.value) maxCombo.value = combo.value;
          nearMissCount.value += 1;
          runOnJS(onNearMiss)();
        }
      }
    }

    let died = false;
    if (hitIndex >= 0) {
      if (shieldActive.value > 0) {
        // Shield absorbs the hit: consume one charge and clear the obstacle.
        shieldActive.value -= 1;
        pool[hitIndex].active = false;
        shakeX.value = withSequence(
          withTiming(-9, { duration: 40 }),
          withTiming(7, { duration: 40 }),
          withTiming(0, { duration: 40 }),
        );
        runOnJS(onShieldBreak)();
      } else {
        died = true;
      }
    }

    // --- Commit pools (single reassign each) ---------------------------------
    obstacles.value = pool.slice();
    coins.value = coinPool.slice();
    powerups.value = puPool.slice();

    if (died) {
      running.value = false;
      shakeX.value = withSequence(
        withTiming(-14, { duration: 45 }),
        withTiming(12, { duration: 45 }),
        withTiming(-8, { duration: 45 }),
        withTiming(6, { duration: 45 }),
        withTiming(0, { duration: 45 }),
      );
      flashOpacity.value = withSequence(withTiming(0.5, { duration: 60 }), withTiming(0, { duration: 400 }));
      // The one crossing that persists anything: everything this run earned,
      // handed over once. No store writes happen anywhere else during a run.
      runOnJS(onDeath)({
        score: Math.floor(score.value),
        coins: runCoins.value,
        maxCombo: maxCombo.value,
        nearMisses: nearMissCount.value,
        powerupsUsed: powerupsUsedCount.value,
      });
      return;
    }
    // Shared values are stable refs, so only the layout/config/callback props
    // below can legitimately change the loop's behaviour.
  }, [width, groundY, playerLeft, playerSize, powerConfig, onCoin, onPowerUp, onShieldBreak, onNearMiss, onLevelUp, onDeath]);

  const frame = useFrameCallback(frameCallback, false);

  const jump = useCallback(() => {
    runOnUI(() => {
      'worklet';
      if (!running.value) return;
      // Each tap is a jump; up to MAX_JUMPS before landing (2 = double jump).
      if (jumpsUsed.value < GAME_CONFIG.MAX_JUMPS) {
        velocityY.value = GAME_CONFIG.JUMP_VELOCITY;
        jumpsUsed.value += 1;
        return;
      }
      // Jumps spent but still airborne: this tap used to do nothing. It is now
      // a dash — slam down. Once per airtime, so it stays a decision rather
      // than a mash. playerY < 0 means off the ground.
      if (playerY.value < 0 && dashUsed.value === 0 && velocityY.value < GAME_CONFIG.DASH_VELOCITY) {
        velocityY.value = GAME_CONFIG.DASH_VELOCITY;
        dashUsed.value = 1;
        runOnJS(onDash)();
      }
    })();
  }, [velocityY, running, jumpsUsed, playerY, dashUsed, onDash]);

  const start = useCallback(() => {
    const initialWidth = width;
    runOnUI(() => {
      'worklet';
      playerY.value = 0;
      velocityY.value = 0;
      score.value = 0;
      runCoins.value = 0;
      speed.value = GAME_CONFIG.BASE_SPEED;
      distanceToNextSpawn.value = GAME_CONFIG.SPAWN_INITIAL_GAP;
      distanceToNextCoin.value = GAME_CONFIG.COIN_MIN_GAP;
      distanceToNextPowerUp.value = POWERUP_CONFIG.INITIAL_GAP * powerConfig.powerupGapScale;
      level.value = 1;
      comboBonus.value = 0;
      comboTick.value = 0;
      maxCombo.value = 0;
      nearMissCount.value = 0;
      powerupsUsedCount.value = 0;
      trailTick.value = 0;
      shakeX.value = 0;
      flashOpacity.value = 0;
      coinPulse.value = 0;
      shieldActive.value = powerConfig.startShield; // Head Start upgrade: begin with a shield
      magnetTimer.value = 0;
      slowmoTimer.value = 0;
      doubleTimer.value = 0;
      ghostTimer.value = 0;
      combo.value = 0;
      comboTimer.value = 0;
      jumpsUsed.value = 0;
      dashUsed.value = 0;
      nextElev.value = 0;
      chainPending.value = 0;
      trail.value = new Array(TRAIL_LENGTH).fill(0);

      const pool = obstacles.value;
      for (let i = 0; i < pool.length; i += 1) {
        pool[i].active = false;
        pool[i].elev = 0;
        pool[i].x = initialWidth + 200;
      }
      obstacles.value = pool.slice();

      const coinPool = coins.value;
      for (let i = 0; i < coinPool.length; i += 1) {
        coinPool[i].active = false;
        coinPool[i].x = initialWidth + 300;
      }
      coins.value = coinPool.slice();

      const puPool = powerups.value;
      for (let i = 0; i < puPool.length; i += 1) {
        puPool[i].active = false;
        puPool[i].x = initialWidth + 400;
      }
      powerups.value = puPool.slice();

      running.value = true;
    })();
    frame.setActive(true);
  }, [
    width,
    powerConfig,
    playerY,
    velocityY,
    score,
    runCoins,
    speed,
    distanceToNextSpawn,
    distanceToNextCoin,
    distanceToNextPowerUp,
    level,
    comboBonus,
    comboTick,
    maxCombo,
    nearMissCount,
    powerupsUsedCount,
    trailTick,
    shakeX,
    flashOpacity,
    coinPulse,
    shieldActive,
    magnetTimer,
    slowmoTimer,
    doubleTimer,
    ghostTimer,
    combo,
    comboTimer,
    jumpsUsed,
    dashUsed,
    nextElev,
    chainPending,
    trail,
    obstacles,
    coins,
    powerups,
    running,
    frame,
  ]);

  const stop = useCallback(() => {
    runOnUI(() => {
      'worklet';
      running.value = false;
    })();
    frame.setActive(false);
  }, [running, frame]);

  return useMemo(
    () => ({
      playerY,
      obstacles,
      coins,
      powerups,
      trail,
      shakeX,
      flashOpacity,
      coinPulse,
      shieldActive,
      magnetTimer,
      slowmoTimer,
      doubleTimer,
      ghostTimer,
      combo,
      score,
      runCoins,
      level,
      comboBonus,
      comboTick,
      jump,
      start,
      stop,
    }),
    [
      playerY,
      obstacles,
      coins,
      powerups,
      trail,
      shakeX,
      flashOpacity,
      coinPulse,
      shieldActive,
      magnetTimer,
      slowmoTimer,
      doubleTimer,
      ghostTimer,
      combo,
      score,
      runCoins,
      level,
      comboBonus,
      comboTick,
      jump,
      start,
      stop,
    ],
  );
}
