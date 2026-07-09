import React from 'react';
import { View, StyleSheet } from 'react-native';

import { SPACING } from '../constants/theme';
import { adsModule, ADS_AVAILABLE, isBannerViewAvailable } from '../ads/native';
import { bannerUnitId } from '../ads/adConfig';

/**
 * Bottom-anchored banner used on the Menu and Game Over screens only.
 * Per the monetization rules, banners are NEVER mounted during active gameplay.
 *
 * Availability is probed via the native module + view manager, so this renders
 * nothing (instead of an "unimplemented component") in Expo Go / on web.
 */
export function BannerAdSlot(): React.ReactElement | null {
  if (!ADS_AVAILABLE || adsModule == null || !isBannerViewAvailable()) {
    return null;
  }

  const { BannerAd, BannerAdSize } = adsModule;

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={bannerUnitId()}
        size={BannerAdSize.BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    width: '100%',
  },
});
