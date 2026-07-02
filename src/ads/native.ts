import { NativeModules, TurboModuleRegistry, UIManager } from 'react-native';

/**
 * Single source of truth for whether Google Mobile Ads is actually usable.
 *
 * It is NOT enough to check that the JS package imports — in Expo Go (and on
 * web) the JS is present but the **native** side is not linked. We therefore
 * probe the registered native module first, and only `require` the library once
 * we know the native module exists, so importing it can never crash the app.
 */

type AdsModule = typeof import('react-native-google-mobile-ads');

const NATIVE_MODULE = 'RNGoogleMobileAdsModule';
const BANNER_VIEW = 'RNGoogleMobileAdsBannerView';

function isNativeLinked(): boolean {
  try {
    const turbo = TurboModuleRegistry?.get?.(NATIVE_MODULE);
    if (turbo != null) return true;
  } catch {
    // ignore — fall through to the legacy bridge check
  }
  try {
    return NativeModules?.[NATIVE_MODULE] != null;
  } catch {
    return false;
  }
}

function resolveAds(): { module: AdsModule | null; available: boolean } {
  if (!isNativeLinked()) return { module: null, available: false };
  try {
    const mod = require('react-native-google-mobile-ads') as AdsModule;
    return { module: mod, available: typeof mod.default === 'function' };
  } catch {
    return { module: null, available: false };
  }
}

const resolved = resolveAds();

/** The ads module, or `null` when ads aren't available on this runtime. */
export const adsModule = resolved.module;

/** True only when the native Google Mobile Ads SDK is linked and usable. */
export const ADS_AVAILABLE = resolved.available;

/** Whether the native banner view is registered (false in Expo Go / web). */
export function isBannerViewAvailable(): boolean {
  try {
    return UIManager.getViewManagerConfig?.(BANNER_VIEW) != null;
  } catch {
    return false;
  }
}
