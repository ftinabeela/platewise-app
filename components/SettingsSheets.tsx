// Settings sheets: sheet/calorie-target (179:1132), sheet/macro-targets (179:1326),
// sheet/reminder-times (179:1530) and sheet/units (179:1736).

import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { RadioRow, Segmented, StepperButton, Toggle } from '@/components/ui/Controls';
import { SectionLabel } from '@/components/ui/Layout';
import { MacroIcon, type MacroKind } from '@/components/ui/Nutrition';
import { useAuth } from '@/context/AuthContext';
import { calcTargetCalories, DEFAULT_TARGET_CALORIES, MIN_TARGET_CALORIES } from '@/src/lib/calories';
import { energyValue, formatClock } from '@/src/lib/format';
import { useData } from '@/src/state/DataContext';
import type { AppSettings, MacroTargets, ReminderKey } from '@/src/types/app';
import { colors, fonts, radius } from '@/src/theme';

type SheetProps = { visible: boolean; onClose: () => void };

// Each sheet is mounted only while open, so it starts from the saved values every time.
const onlyWhenOpen = <P extends SheetProps>(Inner: (p: P) => React.ReactElement) =>
  function Sheet(props: P) {
    return props.visible ? <Inner {...props} /> : null;
  };

export const CalorieTargetSheet = onlyWhenOpen(function CalorieTargetInner({ visible, onClose }: SheetProps) {
  const { profile, saveProfile } = useAuth();
  const { settings } = useData();
  const [mode, setMode] = useState<'auto' | 'manual'>(profile?.targetMode ?? 'auto');
  const [value, setValue] = useState(profile?.targetCalories ?? DEFAULT_TARGET_CALORIES);
  const auto = profile ? calcTargetCalories(profile) : null;

  const shown = mode === 'auto' ? (auto ?? DEFAULT_TARGET_CALORIES) : value;
  const unit = settings.energyUnit;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Daily calorie target"
      footer={
        <Button
          label="Save"
          onPress={async () => {
            await saveProfile({ targetMode: mode, targetCalories: shown });
            onClose();
          }}
        />
      }
    >
      <Segmented
        options={[
          { value: 'auto', label: 'Auto' },
          { value: 'manual', label: 'Manual' },
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m);
          if (m === 'manual') setValue(shown);
        }}
      />
      <Text style={styles.hint}>
        Auto works out your target from your age, height, weight and goal. Choose Manual to set your own number.
        {mode === 'auto' && auto == null ? ' Add your details in Profile first; until then Auto uses 2,000 kcal.' : ''}
      </Text>
      <View style={styles.valueRow}>
        <StepperButton sign="-" size={52} disabled={mode === 'auto' || value <= MIN_TARGET_CALORIES} onPress={() => setValue((v) => Math.max(MIN_TARGET_CALORIES, v - 50))} />
        <View style={styles.value} accessibilityLiveRegion="polite">
          <Text style={styles.number} adjustsFontSizeToFit numberOfLines={1}>
            {energyValue(shown, unit).toLocaleString('en-US')}
          </Text>
          <Text style={styles.unit}>{unit}</Text>
        </View>
        <StepperButton sign="+" size={52} disabled={mode === 'auto' || value >= 5000} onPress={() => setValue((v) => Math.min(5000, v + 50))} />
      </View>
      {mode === 'auto' ? <Text style={styles.small}>+ / − are off while Auto is on.</Text> : <Text style={styles.small}>Steps of 50 kcal. Never below 1,200 kcal.</Text>}
    </BottomSheet>
  );
});

const MACROS: { key: MacroKind; label: string }[] = [
  { key: 'carbs', label: 'Carbs' },
  { key: 'fat', label: 'Fat' },
  { key: 'protein', label: 'Protein' },
];

export const MacroTargetsSheet = onlyWhenOpen(function MacroTargetsInner({ visible, onClose }: SheetProps) {
  const { settings, updateSettings } = useData();
  const [m, setM] = useState<MacroTargets>(settings.macroTargets);
  const total = m.carbs + m.fat + m.protein;
  const ok = total === 100;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Macro targets"
      subtitle="Share of your daily calories. The three must add up to 100%."
      footer={
        <Button
          label="Save"
          disabled={!ok}
          onPress={() => {
            updateSettings({ macroTargets: m });
            onClose();
          }}
        />
      }
    >
      {MACROS.map(({ key, label }) => (
        <View key={key} style={{ marginBottom: 14 }}>
          <View style={styles.macroHead}>
            <MacroIcon kind={key} size={20} />
            <Text style={styles.macroLabel}>{label}</Text>
            <Text style={styles.macroValue}>{m[key]}%</Text>
          </View>
          <Slider
            minimumValue={0}
            maximumValue={100}
            step={5}
            value={m[key]}
            onValueChange={(v) => setM((cur) => ({ ...cur, [key]: Math.round(v) }))}
            minimumTrackTintColor={colors.green}
            maximumTrackTintColor={colors.chipGrey}
            thumbTintColor={colors.green}
            accessibilityLabel={`${label} percent`}
          />
        </View>
      ))}
      <Text style={[styles.total, { color: ok ? colors.green : colors.red }]} accessibilityLiveRegion="polite">
        {ok ? 'Total 100% ✓' : `Total ${total}% · ${total > 100 ? `remove ${total - 100}%` : `add ${100 - total}%`}`}
      </Text>
    </BottomSheet>
  );
});

const REMINDERS: { key: ReminderKey; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'snack', label: 'Snack' },
  { key: 'dinner', label: 'Dinner' },
];

const toDate = (hhmm: string) => {
  const [h, mm] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, mm, 0, 0);
  return d;
};
const fromDate = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export const ReminderTimesSheet = onlyWhenOpen(function ReminderTimesInner({ visible, onClose }: SheetProps) {
  const { settings, updateSettings } = useData();
  const [times, setTimes] = useState<AppSettings['reminderTimes']>(settings.reminderTimes);
  const [editing, setEditing] = useState<ReminderKey | null>(null);

  const setTime = (key: ReminderKey, d: Date) => setTimes((t) => ({ ...t, [key]: { ...t[key], time: fromDate(d) } }));

  const openPicker = (key: ReminderKey) => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: toDate(times[key].time),
        mode: 'time',
        onChange: (e: DateTimePickerEvent, d?: Date) => {
          if (e.type === 'set' && d) setTime(key, d);
        },
      });
    } else {
      setEditing((cur) => (cur === key ? null : key));
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Reminder times"
      subtitle="We remind you to log a meal at these times."
      footer={
        <Button
          label="Save"
          onPress={() => {
            updateSettings({ reminderTimes: times });
            onClose();
          }}
        />
      }
    >
      {REMINDERS.map(({ key, label }) => (
        <View key={key}>
          <View style={styles.reminderRow}>
            <Text style={styles.reminderLabel}>{label}</Text>
            <Pressable onPress={() => openPicker(key)} style={styles.timePill} accessibilityRole="button" accessibilityLabel={`${label} time, ${formatClock(times[key].time)}. Change`}>
              <Text style={styles.timeText}>{formatClock(times[key].time)}</Text>
            </Pressable>
            <Toggle label={`${label} reminder`} value={times[key].enabled} onChange={(v) => setTimes((t) => ({ ...t, [key]: { ...t[key], enabled: v } }))} />
          </View>
          {editing === key && Platform.OS === 'ios' ? (
            <DateTimePicker value={toDate(times[key].time)} mode="time" display="spinner" onChange={(_e, d) => d && setTime(key, d)} />
          ) : null}
        </View>
      ))}
      {!settings.reminders ? <Text style={styles.small}>Meal reminders are off. Turn them on in Settings to get these.</Text> : null}
    </BottomSheet>
  );
});

export const UnitsSheet = onlyWhenOpen(function UnitsInner({ visible, onClose }: SheetProps) {
  const { settings, updateSettings } = useData();
  const [weight, setWeight] = useState(settings.weightUnit);
  const [energy, setEnergy] = useState(settings.energyUnit);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Units"
      footer={
        <Button
          label="Save"
          onPress={() => {
            updateSettings({ weightUnit: weight, energyUnit: energy });
            onClose();
          }}
        />
      }
    >
      <SectionLabel style={{ marginTop: 0 }}>Weight</SectionLabel>
      <RadioRow label="Kilograms (kg)" selected={weight === 'kg'} onPress={() => setWeight('kg')} divider={false} />
      <RadioRow label="Pounds (lb)" selected={weight === 'lb'} onPress={() => setWeight('lb')} divider={false} />
      <SectionLabel style={{ marginTop: 12 }}>Energy</SectionLabel>
      <RadioRow label="Kilocalories (kcal)" selected={energy === 'kcal'} onPress={() => setEnergy('kcal')} divider={false} />
      <RadioRow label="Kilojoules (kJ)" selected={energy === 'kJ'} onPress={() => setEnergy('kJ')} divider={false} />
      <Text style={[styles.small, { marginTop: 10 }]}>Saved in kg and kcal; only the display changes.</Text>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  hint: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, marginTop: 14, lineHeight: 16 },
  valueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 26, paddingHorizontal: 16 },
  value: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexShrink: 1 },
  number: { fontFamily: fonts.bold, fontSize: 44, color: colors.black },
  unit: { fontFamily: fonts.semibold, fontSize: 16, color: colors.muted },
  small: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  macroHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  macroLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  macroValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.black },
  total: { fontFamily: fonts.semibold, fontSize: 13 },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.lightSage,
    borderRadius: radius.card,
    paddingHorizontal: 16,
    minHeight: 52,
    marginBottom: 10,
  },
  reminderLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  timePill: { backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: radius.pill, paddingHorizontal: 12, height: 28, justifyContent: 'center' },
  timeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.black },
});
