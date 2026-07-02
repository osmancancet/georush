import React from 'react';
import { Pressable, Text, StyleSheet, type ViewStyle } from 'react-native';

import { COLORS, SPACING, TYPO } from '../constants/theme';

interface NeonButtonProps {
  label: string;
  onPress: () => void;
  /** 'solid' = filled neon (primary), 'outline' = bordered (secondary). */
  variant?: 'solid' | 'outline';
  style?: ViewStyle;
}

/** Minimal geometric button with a neon accent. */
export function NeonButton({
  label,
  onPress,
  variant = 'solid',
  style,
}: NeonButtonProps): React.ReactElement {
  const isSolid = variant === 'solid';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isSolid ? styles.solid : styles.outline,
        pressed && styles.pressed,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[styles.label, isSolid ? styles.labelSolid : styles.labelOutline]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 220,
  },
  solid: {
    backgroundColor: COLORS.accent,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 16,
    elevation: 6,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: COLORS.textMuted,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  label: {
    fontSize: TYPO.body,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  labelSolid: {
    color: COLORS.background,
  },
  labelOutline: {
    color: COLORS.text,
  },
});
