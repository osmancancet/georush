import React from 'react';
import { TextInput, StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

interface AnimatedNumberProps {
  /** The number to display, read straight off the UI thread. */
  value: SharedValue<number>;
  /** Literal text placed before the number (e.g. `'LEVEL '`). */
  prefix?: string;
  suffix?: string;
  style?: StyleProp<TextStyle>;
}

/**
 * Renders a number that lives in a shared value **without ever re-rendering
 * React**. This is the whole point: a `<Text>` bound to store state forced a
 * React commit per update, and every React commit makes Reanimated clone the
 * shadow tree and pause its own commits — so the frame loop kept computing but
 * its frames stopped reaching the screen. That was the stutter.
 *
 * Reanimated can't animate a `<Text>`'s children, so we drive a read-only
 * `TextInput`'s `text` prop instead — the same technique Reanimated's own
 * `PerformanceMonitor` uses. Both `text` and `defaultValue` are required.
 *
 * Because the animated prop is a **string**, Reanimated's shallow bail-out
 * works for us here: nothing is pushed while the rendered digits are unchanged.
 */
export function AnimatedNumber({ value, prefix = '', suffix = '', style }: AnimatedNumberProps): React.ReactElement {
  const animatedProps = useAnimatedProps(() => {
    const text = prefix + Math.floor(value.value) + suffix;
    return { text, defaultValue: text };
  });

  return (
    <AnimatedTextInput
      // pointerEvents is NOT optional: the whole game screen is a <Pressable
      // onPressIn={jump}>, and an editable={false} TextInput still swallows
      // touches on iOS — without this, tapping the score would silently stop
      // the player from jumping.
      pointerEvents="none"
      editable={false}
      focusable={false}
      caretHidden
      underlineColorAndroid="transparent"
      animatedProps={animatedProps}
      style={[styles.reset, style]}
    />
  );
}

const styles = StyleSheet.create({
  // TextInput carries default insets/padding that <Text> does not; strip them
  // so the HUD lands on the same pixels it did before.
  reset: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
  },
});
