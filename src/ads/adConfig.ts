/**
 * AdMob unit IDs — the single place to plug in real ads.
 *
 * Until you set your own live units below and flip `USE_TEST_ADS` to `false`,
 * the app uses Google's official **Test IDs** (safe: no real inventory, no
 * policy risk). NEVER ship a store build with test IDs — set the reals first.
 *
 * How to go live (do this together):
 *   1. In the AdMob console create an app for Android and one for iOS.
 *   2. Under each app create a **Banner** and an **Interstitial** ad unit.
 *   3. Paste the 4 unit IDs into REAL_AD_UNITS below.
 *   4. Put the two AdMob *app* IDs into app.json → react-native-google-mobile-ads
 *      (androidAppId / iosAppId).
 *   5. Set USE_TEST_ADS = false.
 */

import { Platform } from 'react-native';

import { adsModule } from './native';

/** Flip to `false` once REAL_AD_UNITS below hold your own live unit IDs. */
export const USE_TEST_ADS = false;

/** Real AdMob ad-unit IDs for GeoRush (publisher ca-app-pub-5190936558779400). */
const REAL_AD_UNITS = {
  android: {
    banner: 'ca-app-pub-5190936558779400/8839721030',
    interstitial: 'ca-app-pub-5190936558779400/6983713881',
  },
  ios: {
    banner: 'ca-app-pub-5190936558779400/8997679306',
    interstitial: 'ca-app-pub-5190936558779400/6642978705',
  },
} as const;

/** Google's public Test IDs live on the native module (null in Expo Go / web). */
function testIds(): { BANNER: string; INTERSTITIAL: string } {
  return adsModule?.TestIds ?? { BANNER: '', INTERSTITIAL: '' };
}

function reals(): { banner: string; interstitial: string } {
  return Platform.OS === 'ios' ? REAL_AD_UNITS.ios : REAL_AD_UNITS.android;
}

/** Banner unit id for the current platform (test until USE_TEST_ADS = false). */
export function bannerUnitId(): string {
  return USE_TEST_ADS ? testIds().BANNER : reals().banner;
}

/** Interstitial unit id for the current platform (test until USE_TEST_ADS = false). */
export function interstitialUnitId(): string {
  return USE_TEST_ADS ? testIds().INTERSTITIAL : reals().interstitial;
}
