import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, SPACING, TYPO } from '../constants/theme';
import { SKINS, type Skin } from '../constants/skins';
import { UPGRADE_DEFS, upgradeCost, type UpgradeDef } from '../constants/upgrades';
import { useGameStore } from '../store/gameStore';
import { haptics } from '../utils/haptics';
import { sound } from '../utils/sound';

const COIN_GOLD = '#FFD740';

type Tab = 'skins' | 'powerups';

/** Preview swatch that mirrors the skin's in-game silhouette. */
function SkinSwatch({ skin }: { skin: Skin }): React.ReactElement {
  if (skin.shape === 'triangle') {
    return (
      <View style={styles.swatchBox}>
        <View style={[styles.swatchTriangle, { borderBottomColor: skin.color, shadowColor: skin.glow }]} />
      </View>
    );
  }
  const borderRadius = skin.shape === 'circle' ? 28 : 12;
  const transform = skin.shape === 'diamond' ? [{ rotate: '45deg' }] : undefined;
  return (
    <View style={[styles.swatch, { backgroundColor: skin.color, borderRadius, shadowColor: skin.glow, transform }]} />
  );
}

function SkinCard({ skin }: { skin: Skin }): React.ReactElement {
  const totalCoins = useGameStore((s) => s.totalCoins);
  const unlocked = useGameStore((s) => s.unlockedSkins.includes(skin.id));
  const equipped = useGameStore((s) => s.selectedSkinId === skin.id);
  const buySkin = useGameStore((s) => s.buySkin);
  const selectSkin = useGameStore((s) => s.selectSkin);
  const canAfford = totalCoins >= skin.cost;

  const onPress = () => {
    if (equipped) return;
    if (unlocked) {
      selectSkin(skin.id);
      haptics.light();
      sound.play('button');
    } else if (canAfford) {
      if (buySkin(skin.id)) {
        haptics.success();
        sound.play('powerup');
      }
    } else {
      haptics.medium();
    }
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, equipped && styles.cardEquipped, pressed && styles.pressed]}
    >
      <SkinSwatch skin={skin} />
      <Text style={styles.name} numberOfLines={1}>
        {skin.name}
      </Text>
      {equipped ? (
        <Text style={styles.equipped}>EQUIPPED</Text>
      ) : unlocked ? (
        <Text style={styles.equip}>EQUIP</Text>
      ) : (
        <View style={styles.priceRow}>
          <View style={styles.coinDot} />
          <Text style={[styles.price, !canAfford && styles.locked]}>{skin.cost}</Text>
        </View>
      )}
    </Pressable>
  );
}

function UpgradeCard({ def }: { def: UpgradeDef }): React.ReactElement {
  const level = useGameStore((s) => s.upgrades[def.key]);
  const totalCoins = useGameStore((s) => s.totalCoins);
  const upgradePowerUp = useGameStore((s) => s.upgradePowerUp);
  const maxed = level >= def.maxLevel;
  const cost = maxed ? 0 : upgradeCost(def, level);
  const affordable = totalCoins >= cost;

  const onBuy = () => {
    if (maxed) return;
    if (affordable && upgradePowerUp(def.key)) {
      haptics.success();
      sound.play('powerup');
    } else haptics.medium();
  };

  return (
    <View style={styles.upgradeCard}>
      <Text style={styles.upgradeIcon}>{def.icon}</Text>
      <View style={styles.upgradeInfo}>
        <Text style={styles.name}>{def.name}</Text>
        <Text style={styles.desc}>{def.desc}</Text>
        <View style={styles.dots}>
          {Array.from({ length: def.maxLevel }).map((_, i) => (
            <View key={i} style={[styles.dot, i < level && styles.dotFilled]} />
          ))}
        </View>
        <Text style={styles.value}>
          {def.valueLabel(level)}
          {maxed ? '' : `  →  ${def.valueLabel(level + 1)}`}
        </Text>
      </View>
      <View style={styles.upgradeRight}>
        {maxed ? (
          <Text style={styles.maxed}>MAX</Text>
        ) : (
          <Pressable onPress={onBuy} style={({ pressed }) => [styles.buyBtn, pressed && styles.pressed]}>
            <View style={styles.coinDot} />
            <Text style={[styles.buyText, !affordable && styles.locked]}>{cost}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function ShopScreen(): React.ReactElement {
  const totalCoins = useGameStore((s) => s.totalCoins);
  const goToMenu = useGameStore((s) => s.goToMenu);
  const [tab, setTab] = useState<Tab>('skins');

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={goToMenu} hitSlop={12} style={styles.back}>
          <Text style={styles.backText}>‹ BACK</Text>
        </Pressable>
        <Text style={styles.title}>SHOP</Text>
        <View style={styles.balance}>
          <View style={styles.coinDot} />
          <Text style={styles.balanceText}>{totalCoins}</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        <Pressable
          onPress={() => setTab('skins')}
          style={[styles.tab, tab === 'skins' && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === 'skins' && styles.tabTextActive]}>SKINS</Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('powerups')}
          style={[styles.tab, tab === 'powerups' && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === 'powerups' && styles.tabTextActive]}>POWER-UPS</Text>
        </Pressable>
      </View>

      {tab === 'skins' ? (
        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {SKINS.map((skin) => (
            <SkinCard key={skin.id} skin={skin} />
          ))}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.upgradeList} showsVerticalScrollIndicator={false}>
          {UPGRADE_DEFS.map((def) => (
            <UpgradeCard key={def.key} def={def} />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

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
  balance: { minWidth: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  balanceText: { color: COIN_GOLD, fontSize: TYPO.heading, fontWeight: '900' },
  tabs: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tabActive: { borderColor: COLORS.accent },
  tabText: { color: COLORS.textMuted, fontSize: TYPO.label, fontWeight: '900', letterSpacing: 2 },
  tabTextActive: { color: COLORS.accent },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
  },
  card: {
    width: '47%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    paddingVertical: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardEquipped: { borderColor: COLORS.accent },
  pressed: { opacity: 0.8 },
  swatch: {
    width: 56,
    height: 56,
    borderRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 6,
  },
  swatchBox: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchTriangle: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 28,
    borderRightWidth: 28,
    borderBottomWidth: 56,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 6,
  },
  name: { color: COLORS.text, fontSize: TYPO.body, fontWeight: '700' },
  desc: { color: COLORS.textMuted, fontSize: TYPO.label, fontWeight: '600' },
  equipped: { color: COLORS.accent, fontSize: TYPO.label, fontWeight: '900', letterSpacing: 2 },
  equip: { color: COLORS.text, fontSize: TYPO.label, fontWeight: '900', letterSpacing: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  price: { color: COIN_GOLD, fontSize: TYPO.body, fontWeight: '900' },
  locked: { color: COLORS.textMuted },
  coinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COIN_GOLD,
    borderWidth: 2,
    borderColor: '#FFF3C4',
  },

  upgradeList: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl, gap: SPACING.sm },
  upgradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
  },
  upgradeIcon: { fontSize: 30 },
  upgradeInfo: { flex: 1, gap: 4 },
  dots: { flexDirection: 'row', gap: 5, marginTop: 2 },
  dot: { width: 16, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.15)' },
  dotFilled: { backgroundColor: COLORS.accent },
  value: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', marginTop: 2 },
  upgradeRight: { minWidth: 64, alignItems: 'flex-end', justifyContent: 'center' },
  maxed: { color: COLORS.accent, fontSize: TYPO.body, fontWeight: '900', letterSpacing: 1 },
  buyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 10,
  },
  buyText: { color: COIN_GOLD, fontSize: TYPO.body, fontWeight: '900' },
});
