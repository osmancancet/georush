import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';

import { COLORS, SPACING, TYPO } from '../constants/theme';
import { useGameStore } from '../store/gameStore';
import { haptics } from '../utils/haptics';
import { sound } from '../utils/sound';
import { leaderboard } from '../utils/leaderboard';

const PRIVACY_URL = 'https://osmancancet.github.io/georush-privacy/';

/** A labelled on/off row. */
function Toggle({
  label,
  desc,
  value,
  onToggle,
}: {
  label: string;
  desc: string;
  value: boolean;
  onToggle: () => void;
}): React.ReactElement {
  return (
    <Pressable onPress={onToggle} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowDesc}>{desc}</Text>
      </View>
      <View style={[styles.switch, value && styles.switchOn]}>
        <View style={[styles.knob, value && styles.knobOn]} />
      </View>
    </Pressable>
  );
}

/** A tappable action row (no toggle). */
function ActionRow({ label, desc, onPress }: { label: string; desc: string; onPress: () => void }): React.ReactElement {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowDesc}>{desc}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

export function SettingsScreen(): React.ReactElement {
  const muted = useGameStore((s) => s.muted);
  const hapticsOff = useGameStore((s) => s.hapticsOff);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const toggleHaptics = useGameStore((s) => s.toggleHaptics);
  const goToMenu = useGameStore((s) => s.goToMenu);

  const onBack = () => {
    sound.play('button');
    goToMenu();
  };

  const onSound = () => {
    // Toggle first, then play through the *new* state so enabling sound gives
    // instant confirmation and disabling it goes quiet immediately.
    toggleMute();
    if (muted) sound.play('button'); // was muted, now on
  };

  const onHaptics = () => {
    toggleHaptics();
    if (hapticsOff) haptics.light(); // was off, now on — confirm with a tap
  };

  const onLeaderboard = () => {
    sound.play('button');
    void (async () => {
      const result = await leaderboard.present();
      if (result === 'ok') return;
      Alert.alert(
        result === 'unsupported' ? 'Kullanılamıyor' : result === 'not-signed-in' ? 'Game Center kapalı' : 'Açılamadı',
        result === 'unsupported'
          ? 'Sıralama bu cihazda kullanılamıyor.'
          : result === 'not-signed-in'
            ? 'Sıralamayı görmek için Game Center’a giriş yap:\nAyarlar → Game Center. Sonra oyunu yeniden başlat.'
            : 'Şu an bağlanılamadı. İnternetini kontrol edip tekrar dene.',
        [{ text: 'Tamam' }],
      );
    })();
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={12} style={styles.back}>
          <Text style={styles.backText}>‹ BACK</Text>
        </Pressable>
        <Text style={styles.title}>SETTINGS</Text>
        <View style={styles.back} />
      </View>

      <View style={styles.list}>
        <Text style={styles.section}>GAME</Text>
        <Toggle label="Sound" desc="Sound effects" value={!muted} onToggle={onSound} />
        <Toggle label="Vibration" desc="Haptic feedback" value={!hapticsOff} onToggle={onHaptics} />

        {leaderboard.supported ? (
          <>
            <Text style={styles.section}>GAME CENTER</Text>
            <ActionRow label="Leaderboard" desc="See the global high scores" onPress={onLeaderboard} />
          </>
        ) : null}

        <Text style={styles.section}>ABOUT</Text>
        <ActionRow
          label="Privacy Policy"
          desc="How your data is handled"
          onPress={() => {
            sound.play('button');
            void Linking.openURL(PRIVACY_URL).catch(() => {});
          }}
        />
        <Text style={styles.version}>{`GeoRush v${Constants.expoConfig?.version ?? '1.2.0'}`}</Text>
      </View>
    </SafeAreaView>
  );
}

const COIN_GOLD = '#FFD740';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  back: { minWidth: 72 },
  backText: { color: COLORS.textMuted, fontSize: TYPO.body, fontWeight: '800', letterSpacing: 1 },
  title: { color: COLORS.text, fontSize: TYPO.heading, fontWeight: '900', letterSpacing: 4 },
  list: { paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  section: {
    color: COLORS.textMuted,
    fontSize: TYPO.label,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: SPACING.lg,
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  pressed: { opacity: 0.8 },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { color: COLORS.text, fontSize: TYPO.body, fontWeight: '800' },
  rowDesc: { color: COLORS.textMuted, fontSize: TYPO.label, fontWeight: '600' },
  chevron: { color: COLORS.textMuted, fontSize: 28, fontWeight: '400' },
  switch: {
    width: 52,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    padding: 3,
    justifyContent: 'center',
  },
  switchOn: { backgroundColor: COLORS.accent },
  knob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFF',
    alignSelf: 'flex-start',
  },
  knobOn: { alignSelf: 'flex-end' },
  version: {
    color: COLORS.textMuted,
    fontSize: TYPO.label,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: SPACING.xl,
  },
});
