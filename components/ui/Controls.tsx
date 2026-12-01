// Small controls: PW/Toggle, PW/Radio, PW/Settings Row (+ toggle variant), segmented
// two-option switch, chips, round icon buttons and the gold +/- stepper.

import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/src/icons/Icon';
import { colors, fonts, goldGradient, radius } from '@/src/theme';

export function Toggle({
  value,
  onChange,
  disabled,
  label,
}: {
  value: boolean;
  onChange?: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  const [anim] = useState(() => new Animated.Value(value ? 1 : 0));
  useEffect(() => {
    Animated.timing(anim, { toValue: value ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [value, anim]);
  const bg = anim.interpolate({ inputRange: [0, 1], outputRange: [colors.chipGrey, colors.green] });
  const x = anim.interpolate({ inputRange: [0, 1], outputRange: [3, 21] });
  return (
    <Pressable
      onPress={() => onChange?.(!value)}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled: !!disabled }}
    >
      <Animated.View style={[styles.toggle, { backgroundColor: bg }]}>
        <Animated.View style={[styles.knob, { transform: [{ translateX: x }] }]} />
      </Animated.View>
    </Pressable>
  );
}

export function Radio({ selected }: { selected: boolean }) {
  return selected ? <Icon name="radioOn" size={22} /> : <View style={styles.radioOff} />;
}

export function RadioRow({ label, selected, onPress, divider = true }: { label: string; selected: boolean; onPress: () => void; divider?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.radioRow, divider && styles.radioDivider]}
    >
      <Radio selected={selected} />
      <Text style={[styles.radioLabel, selected && { fontFamily: fonts.semibold }]}>{label}</Text>
    </Pressable>
  );
}

type SettingsRowProps = {
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  chevron?: boolean;
  toggle?: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean };
  danger?: boolean;
  dimmed?: boolean;
};

export function SettingsRow({ icon, label, value, onPress, chevron = !!onPress, toggle, danger, dimmed }: SettingsRowProps) {
  const content = (
    <>
      <View style={styles.iconBg}>
        <Icon name={icon} size={18} />
      </View>
      <Text style={[styles.rowLabel, danger && { color: colors.red }]} numberOfLines={2}>
        {label}
      </Text>
      {value ? (
        <Text style={styles.rowValue} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {toggle ? <Toggle value={toggle.value} onChange={toggle.onChange} disabled={toggle.disabled} label={label} /> : null}
      {chevron ? <Text style={styles.chevron}>›</Text> : null}
    </>
  );
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.row, dimmed && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={[styles.row, dimmed && { opacity: 0.5 }]}>{content}</View>;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.segmented, style]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, { backgroundColor: active ? colors.darkButton : colors.sage }]}
          >
            <Text style={[styles.segmentText, { color: active ? colors.white : colors.black }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, { backgroundColor: active ? colors.darkButton : colors.sage }]}
    >
      <Text style={[styles.chipText, { color: active ? colors.white : colors.black }]}>{label}</Text>
    </Pressable>
  );
}

/** Sage circle with an icon (back arrow, close X). */
export function CircleButton({
  icon,
  onPress,
  size = 50,
  iconSize = 24,
  label,
  color = colors.sage,
  style,
  children,
}: {
  icon?: IconName;
  onPress: () => void;
  size?: number;
  iconSize?: number;
  label: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' },
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      {icon ? <Icon name={icon} width={icon === 'arrowLeft' ? iconSize : iconSize} height={icon === 'arrowLeft' ? iconSize * 0.56 : iconSize} /> : null}
      {children}
    </Pressable>
  );
}

/** Gold gradient circle (Landing arrow, +/- steppers). */
export function GoldCircle({
  size,
  onPress,
  disabled,
  label,
  children,
}: {
  size: number;
  onPress?: () => void;
  disabled?: boolean;
  label: string;
  children: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      style={({ pressed }) => [{ opacity: disabled ? 0.4 : pressed ? 0.75 : 1 }]}
    >
      <LinearGradient
        colors={goldGradient}
        start={{ x: 0.24, y: 0.12 }}
        end={{ x: 0.8, y: 0.8 }}
        style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}
      >
        {children}
      </LinearGradient>
    </Pressable>
  );
}

export function StepperButton({ sign, onPress, disabled, size = 56 }: { sign: '+' | '-'; onPress: () => void; disabled?: boolean; size?: number }) {
  return (
    <GoldCircle size={size} onPress={onPress} disabled={disabled} label={sign === '+' ? 'Increase' : 'Decrease'}>
      <Text style={styles.stepperText}>{sign === '+' ? '+' : '–'}</Text>
    </GoldCircle>
  );
}

const styles = StyleSheet.create({
  toggle: { width: 46, height: 28, borderRadius: 14, justifyContent: 'center' },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.white },
  radioOff: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.chipGrey, backgroundColor: colors.white },
  radioRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  radioDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  radioLabel: { fontFamily: fonts.medium, fontSize: 15, color: colors.black },
  row: {
    minHeight: 58,
    borderRadius: radius.card,
    backgroundColor: colors.lightSage,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBg: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.whiteGlass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  rowValue: { flexShrink: 1, maxWidth: '45%', fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  chevron: { fontFamily: fonts.medium, fontSize: 22, color: colors.muted },
  segmented: { flexDirection: 'row', gap: 10 },
  segment: { flex: 1, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontFamily: fonts.semibold, fontSize: 15 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 9 },
  chipText: { fontFamily: fonts.semibold, fontSize: 13 },
  stepperText: { fontFamily: fonts.bold, fontSize: 24, color: colors.black, marginTop: -2 },
});
