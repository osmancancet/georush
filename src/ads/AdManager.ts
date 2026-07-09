/**
 * AdManager — a thin, defensive wrapper around `react-native-google-mobile-ads`.
 *
 * Rules enforced here:
 *  - Uses Google's official **Test IDs** only (never real ad units in code).
 *  - Interstitials are gated behind a **90-second cooldown** so the player is
 *    never spammed when retrying quickly.
 *  - Banners are handled separately by <BannerAdSlot/>; this manager owns the
 *    full-screen interstitial lifecycle (preload → show → reload).
 *
 * The native module is unavailable in Expo Go. Every entry point degrades
 * gracefully (does nothing, calls callbacks immediately) so the game keeps
 * running there; ads light up automatically in a dev/production build.
 */

// `react-native-google-mobile-ads` is a native module — availability is probed
// centrally (see ./native) so the app still boots where it isn't linked (Expo Go).
import { adsModule as ads, ADS_AVAILABLE } from './native';
import { interstitialUnitId } from './adConfig';

export { ADS_AVAILABLE };

/** Interstitial may show at most once per this window. */
const INTERSTITIAL_COOLDOWN_MS = 90 * 1000;

class AdManagerImpl {
  private initialized = false;
  private interstitial: import('react-native-google-mobile-ads').InterstitialAd | null = null;
  private interstitialLoaded = false;
  private lastInterstitialShownAt = 0;
  /** Listener unsubscribe handles for the current interstitial instance. */
  private unsubscribers: Array<() => void> = [];

  /** Initialize the SDK once and preload the first interstitial. */
  async initialize(): Promise<void> {
    if (!ADS_AVAILABLE || this.initialized || ads == null) return;
    this.initialized = true;
    try {
      await ads.default().initialize();
    } catch {
      // Initialization can fail on misconfigured native projects — ignore and
      // keep the game fully playable without ads.
    }
    this.loadInterstitial();
  }

  /** Create a fresh interstitial instance and begin loading it. */
  private loadInterstitial(): void {
    if (!ADS_AVAILABLE || ads == null) return;
    this.disposeInterstitial();

    const { InterstitialAd, AdEventType } = ads;
    const interstitial = InterstitialAd.createForAdRequest(interstitialUnitId(), {
      requestNonPersonalizedAdsOnly: true,
    });

    this.unsubscribers.push(
      interstitial.addAdEventListener(AdEventType.LOADED, () => {
        this.interstitialLoaded = true;
      }),
      interstitial.addAdEventListener(AdEventType.ERROR, () => {
        this.interstitialLoaded = false;
      }),
    );

    this.interstitial = interstitial;
    this.interstitialLoaded = false;
    try {
      interstitial.load();
    } catch {
      // Network/load errors are non-fatal; we simply won't show this round.
    }
  }

  /** Tear down listeners for the current interstitial instance. */
  private disposeInterstitial(): void {
    for (const unsub of this.unsubscribers) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
    this.unsubscribers = [];
    this.interstitial = null;
    this.interstitialLoaded = false;
  }

  /** Whether an interstitial is loaded and the cooldown has elapsed. */
  canShowInterstitial(now: number): boolean {
    return (
      ADS_AVAILABLE &&
      this.interstitialLoaded &&
      this.interstitial != null &&
      now - this.lastInterstitialShownAt >= INTERSTITIAL_COOLDOWN_MS
    );
  }

  /**
   * Show the interstitial if allowed, otherwise continue immediately.
   * `onClosed` always runs exactly once — when the ad is dismissed, when it
   * errors, or synchronously when no ad is shown — so callers can safely use it
   * to resume the game flow.
   */
  showInterstitial(onClosed: () => void): void {
    const now = Date.now();
    const interstitial = this.interstitial;

    if (!this.canShowInterstitial(now) || interstitial == null || ads == null) {
      onClosed();
      return;
    }

    const { AdEventType } = ads;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      // Always preload the next interstitial for a future Game Over.
      this.loadInterstitial();
      onClosed();
    };

    this.unsubscribers.push(
      interstitial.addAdEventListener(AdEventType.CLOSED, () => {
        this.lastInterstitialShownAt = Date.now();
        finish();
      }),
      interstitial.addAdEventListener(AdEventType.ERROR, () => {
        finish();
      }),
    );

    try {
      interstitial.show();
    } catch {
      finish();
    }
  }
}

/** App-wide singleton. */
export const AdManager = new AdManagerImpl();
