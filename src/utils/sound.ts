/**
 * Sound effects — a tiny, crash-proof wrapper around expo-audio.
 *
 * One preloaded player per SFX; each event seeks to 0 and plays (fast retrigger).
 * Everything is guarded so the game runs perfectly silent if audio is unavailable
 * (web / misconfigured native). Honors the persisted mute flag from the store.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

const SOURCES = {
  coin: require('../../assets/sfx/coin.m4a'),
  jump: require('../../assets/sfx/jump.m4a'),
  powerup: require('../../assets/sfx/powerup.m4a'),
  combo: require('../../assets/sfx/combo.m4a'),
  levelup: require('../../assets/sfx/levelup.m4a'),
  death: require('../../assets/sfx/death.m4a'),
  shield: require('../../assets/sfx/shield.m4a'),
  button: require('../../assets/sfx/button.m4a'),
} as const;

export type SfxName = keyof typeof SOURCES;

const VOLUMES: Record<SfxName, number> = {
  coin: 0.55,
  jump: 0.4,
  powerup: 0.7,
  combo: 0.6,
  levelup: 0.75,
  death: 0.7,
  shield: 0.6,
  button: 0.5,
};

const players: Partial<Record<SfxName, AudioPlayer>> = {};
let ready = false;
let muted = false;

export const sound = {
  /** Preload all SFX. Call once at app start. Safe to call more than once. */
  async init(): Promise<void> {
    if (ready) return;
    try {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false });
      (Object.keys(SOURCES) as SfxName[]).forEach((key) => {
        const p = createAudioPlayer(SOURCES[key]);
        p.volume = VOLUMES[key];
        players[key] = p;
      });
      ready = true;
    } catch {
      // Audio not available on this runtime — the game just stays silent.
    }
  },

  /** Mute/unmute all SFX (driven by the persisted store flag). */
  setMuted(value: boolean): void {
    muted = value;
  },

  /** Fire a one-shot sound effect. No-op when muted or not initialized. */
  play(name: SfxName): void {
    if (muted || !ready) return;
    const p = players[name];
    if (!p) return;
    try {
      p.seekTo(0);
      p.play();
    } catch {
      // ignore transient playback errors
    }
  },
};
