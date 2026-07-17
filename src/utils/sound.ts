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
  dash: require('../../assets/sfx/dash.m4a'),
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
  dash: 0.5,
  powerup: 0.7,
  combo: 0.6,
  levelup: 0.75,
  death: 0.7,
  shield: 0.6,
  button: 0.5,
};

/**
 * Master kill-switch. OFF at the user's direction: sound correlated with frame
 * stutter on their device across two fix attempts (cold audio-session
 * reactivation, then the zone-change React commit), and they chose to ship
 * without audio rather than iterate again. With this false, init() never
 * creates a single player and play() is a pure no-op — zero native audio work.
 * Re-enabling is this one flag.
 */
const SOUND_ENABLED = false;

const players: Partial<Record<SfxName, AudioPlayer>> = {};
const lastPlayed: Partial<Record<SfxName, number>> = {};
/** Min ms between two plays of the SAME sound — collapses bursts (e.g. a 3-coin
 *  cluster fires one blip, not three) so rapid pickups never hitch the frame. */
const THROTTLE_MS = 55;
let ready = false;
let muted = false;

export const sound = {
  /** Preload all SFX. Call once at app start. Safe to call more than once. */
  async init(): Promise<void> {
    if (!SOUND_ENABLED || ready) return;
    try {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false });
      (Object.keys(SOURCES) as SfxName[]).forEach((key) => {
        // keepAudioSessionActive: without it iOS deactivates the audio session
        // ~100ms after each SFX ends, so the *next* play pays a cold
        // AVAudioSession.setActive — a synchronous JS-thread stall mid-run.
        const p = createAudioPlayer(SOURCES[key], { keepAudioSessionActive: true });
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

  /** Fire a one-shot sound effect. No-op when muted or not initialized.
   *  Throttled per-sound so bursts (coin clusters, rapid taps) can't stack up. */
  play(name: SfxName): void {
    if (muted || !ready) return;
    const p = players[name];
    if (!p) return;
    const now = Date.now();
    if (now - (lastPlayed[name] ?? 0) < THROTTLE_MS) return;
    lastPlayed[name] = now;
    try {
      p.seekTo(0);
      p.play();
    } catch {
      // ignore transient playback errors
    }
  },
};
