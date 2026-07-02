# GeoRush

A hyper-casual geometric infinite runner built with **Expo + React Native + TypeScript**.
Tap to jump a neon square over incoming red obstacles while grabbing gold coins. The
game is split into **levels** that get progressively harder — each level the world
scrolls faster, the gaps between obstacles tighten, and obstacles grow taller (always
within a height a single jump can clear). Collectible **coins** buy **skins** in the shop, rare
**power-ups** (shield / magnet / slow-mo) shake up each run, a **daily reward** keeps a
streak going, and the whole thing is dripping with juice (motion trail, parallax depth,
screen-shake, haptics). Ultra-minimalist, 60 FPS, dark/neon.

## Tech stack

| Concern        | Choice                                                            |
| -------------- | ----------------------------------------------------------------- |
| Framework      | Expo (managed) SDK 56, React Native 0.85, React 19                |
| Language       | Strict TypeScript                                                 |
| Animation      | `react-native-reanimated` v4 (UI-thread game loop, no physics lib)|
| State          | `zustand` (+ persisted meta-progression via AsyncStorage)         |
| Feel           | `expo-haptics` (tap / coin / level-up / death feedback)           |
| Ads            | `react-native-google-mobile-ads` (Google **Test IDs**)           |
| Safe area      | `react-native-safe-area-context`                                  |

## Project structure

```
App.tsx                     # Root state machine: menu / shop / playing / gameover
src/
  constants/
    config.ts               # All gameplay tuning (physics, levels, coins, daily)
    theme.ts                # Colors, typography, spacing
    themes.ts               # World theme zones (palette per level band)
    skins.ts                # Player skin catalog (id, colour, cost)
    powerups.ts             # Power-up catalog + tuning (shield/magnet/slow-mo)
    upgrades.ts             # Power-up upgrade curves + PowerConfig derivation
    achievements.ts         # Achievement/mission catalog + progress helpers
  store/
    gameStore.ts            # zustand store; persists coins, skins, daily, stats
  utils/
    date.ts                 # Local day keys for the daily reward
    haptics.ts              # Crash-proof expo-haptics wrapper
  ads/
    native.ts               # Probes whether the native ads SDK is actually linked
    AdManager.ts            # Interstitial lifecycle + 90s cooldown (Test IDs)
  game/
    types.ts                # Shared types (GameState, ObstacleData, CoinData, ...)
    useGameEngine.ts        # 60 FPS Reanimated loop (physics/spawn/coins/trail/death FX)
  components/
    Player.tsx              # Skinned square (animated translateY)
    PlayerTrail.tsx         # Fading motion-trail echoes
    ObstacleView.tsx        # Pooled obstacle slot (rectangle or triangle)
    CoinView.tsx            # Pooled collectible coin
    PowerUpView.tsx         # Pooled power-up orb (shield/magnet/slow-mo)
    ShieldRing.tsx          # Cyan ring shown while a shield is held
    SlowMoOverlay.tsx       # Violet wash while slow-mo is active
    PowerUpHud.tsx          # Active power-up chips with draining bars
    ParallaxBackground.tsx  # Slow-drifting ambient shapes
    DeathOverlay.tsx        # Red flash on death (paired with screen-shake)
    Ground.tsx              # Ground line
    ScoreDisplay.tsx        # Big score text
    LiveScore.tsx           # Store-subscribed score wrapper
    LiveLevel.tsx           # Store-subscribed "LEVEL N" HUD
    CoinHud.tsx             # Live in-run coin counter (pulses on pickup)
    ComboHud.tsx            # Near-miss combo counter + floating bonus
    LevelUpFlash.tsx        # Animated flash on each level-up
    ZoneFlash.tsx           # Zone-entry flash + "ZONE · NAME" banner
    NeonButton.tsx          # Reusable button
    BannerAdSlot.tsx        # Bottom banner (menu + game over only)
  screens/
    MenuScreen.tsx          # Branding, stats, daily reward, missions, start + shop
    ShopScreen.tsx          # Tabs: buy/equip skins + buy power-up upgrades
    AchievementsScreen.tsx  # Missions list with progress + claimable rewards
    GameScreen.tsx
    GameOverScreen.tsx
```

## Meta-progression & retention

The loop that keeps players coming back:

- **Coins** — gold coins spawn in jump-height rows; grabbing them feeds a persistent
  balance (HUD counter pulses on pickup, with a haptic tick).
- **Power-ups** — rare orbs grant a timed edge: 🛡 **shield** (absorbs one hit instead
  of dying, shown as a ring around the player), 🧲 **magnet** (pulls nearby coins in),
  ⏱ **slow-mo** (slows the world, with a violet wash). Active effects show in a HUD with
  draining bars.
- **Near-miss combos** — clearing an obstacle by a *tight* margin chains a combo
  (`COMBO ×N`) and pays escalating bonus coins. Combos decay if you stop taking risks,
  so skilled, close jumps are rewarded. Your best combo persists.
- **Skin shop** — 8 neon skins unlocked with coins and equipped from the shop; the
  equipped skin colours the player and its trail. A pure cosmetic coin sink.
- **Power-up upgrades** — a second shop tab where coins permanently buff power-ups:
  longer magnet/slow-mo, a shield that absorbs more hits, and higher power-up spawn
  rate. The engine reads the upgrade-derived `PowerConfig` at the start of each run.
- **Daily reward + streak** — one claim per calendar day; consecutive days grow the
  payout (capped), tracked as a streak on the menu.
- **Missions / achievements** — 14 milestone goals (runs played, score, level, combo,
  coins, power-ups, near-misses, skins owned) each pay out coins when claimed. A trophy
  badge on the menu shows how many are ready to claim.
- **Stats** — best score, max level, best combo, runs played, and lifetime coins all
  persist across launches.
- **Juice** — motion trail, parallax background, level-up flash, death screen-shake +
  red flash, and haptics throughout (`expo-haptics`).

All persisted state (coins, unlocked/equipped skins, daily streak, stats, high score)
is saved via `zustand` + AsyncStorage; only the live run is transient.

## How the game loop works

A single `useFrameCallback` in [`useGameEngine`](src/game/useGameEngine.ts) runs
entirely on the Reanimated UI thread every frame:

1. Integrates score and ramps `speed` with score.
2. Integrates player jump physics (gravity + velocity, clamped delta-time).
3. Scrolls a fixed **object pool** of obstacles left; frees off-screen slots.
4. Spawns on a constant pixel cadence (consistent spacing at any speed).
5. Runs AABB collision with a small forgiveness padding.

It only crosses to the JS thread for a throttled (~10 Hz) score push and once for
game over (`runOnJS`), so rendering stays smooth.

## Levels & progressive difficulty

Your **level** is derived from the score (`levelForScore` in `config.ts`,
`SCORE_PER_LEVEL` points each). As the level rises, three things ramp up together:

| Knob                  | Effect per level                          | Config |
| --------------------- | ----------------------------------------- | ------ |
| Scroll speed          | climbs with score up to a cap             | `SPEED_PER_SCORE`, `MAX_SPEED` |
| Spawn spacing         | gaps tighten down to a fair floor         | `GAP_TIGHTEN_PER_LEVEL`, `MIN_GAP_FLOOR` |
| Obstacle size         | grows up to a clearable ceiling           | `SIZE_GROWTH_PER_LEVEL`, `OBSTACLE_SIZE_CEILING` |

The HUD shows the live `LEVEL N` under the score, a **LEVEL UP** flash plays on each
advance, and the Game Over screen reports the level you reached. The curve is tuned so
it stays *fair* — the jump apex always clears the tallest possible obstacle and the
spawn-gap floor guarantees there's room to land. (Validated headlessly; see notes below.)

Every few levels the world enters a new **theme zone** (NEON → OCEAN → SUNSET → VOID →
TOXIC → EMBER, cycling), recolouring the background/ground/floor with an entry flash and
a "ZONE · NAME" banner — so deep runs keep looking fresh. See `constants/themes.ts`.

## Running it

> ⚠️ **`react-native-google-mobile-ads` requires native code**, so the ads do not
> run in **Expo Go**. The app is written to degrade gracefully there (it runs
> fully, just without ads). To see ads, build a development client:

```bash
npm install

# Expo Go (gameplay only, no ads):
npx expo start

# Native dev build (with ads) — pick your platform:
npx expo run:ios
npx expo run:android
# or via EAS:  eas build --profile development
```

Type-check at any time:

```bash
npm run typecheck
```

## Monetization rules (as implemented)

- **Banner ads**: bottom of the Menu and Game Over screens only — never during
  active gameplay.
- **Interstitial ads**: offered when retrying from Game Over, gated by a strict
  **90-second cooldown** so quick retries are never spammed.
- All ad units use **Google Test IDs**. Replace them with real units (and the
  app IDs in `app.json` → `react-native-google-mobile-ads`) before shipping.

## Tuning the feel

Everything game-feel related lives in [`src/constants/config.ts`](src/constants/config.ts)
— jump height (`GRAVITY` / `JUMP_VELOCITY`), difficulty ramp (`BASE_SPEED`,
`SPEED_PER_SCORE`, `MAX_SPEED`), spawn spacing, and obstacle sizes. No gameplay
numbers are hard-coded anywhere else.
