// PW/Button/Primary (dark pill) and PW/Button/Secondary (olive tint pill).
// The hard 4 px shadow under each button is drawn as a layer, so it looks the same on
// iPhone and Android.

import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '@/src/theme';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
  /** Shown at the right edge (Landing: the gold arrow circle). */
  trailing?: ReactNode;
  accessibilityLabel?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  height = 48,
  style,
  trailing,
  accessibilityLabel,
}: Props) {
  const primary = variant === 'primary';
  const inactive = disabled || loading;
  return (
    <View style={[{ height: height + 4 }, inactive && styles.inactive, style]}>
      <View style={[styles.shadow, { height, top: 4 }, !primary && styles.shadowSecondary]} />
      <Pressable
        onPress={onPress}
        disabled={inactive}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: !!inactive, busy: !!loading }}
        style={({ pressed }) => [
          styles.button,
          { height },
          primary ? styles.primary : styles.secondary,
          pressed && { transform: [{ translateY: 2 }] },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={primary ? colors.white : colors.black} />
        ) : (
          <Text style={[styles.label, { color: primary ? colors.white : colors.black }]} numberOfLines={1}>
            {label}
          </Text>
        )}
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  shadowSecondary: { backgroundColor: 'rgba(0, 0, 0, 0.18)' },
  button: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  // Both fills are see-through in the design, so they take on the colour behind them.
  primary: { backgroundColor: colors.darkButton },
  secondary: { backgroundColor: colors.oliveTint },
  label: { fontFamily: fonts.semibold, fontSize: 15 },
  trailing: { position: 'absolute', right: 6, top: 0, bottom: 0, justifyContent: 'center' },
  inactive: { opacity: 0.55 },
});
