// sheet/update-weight (Figma 145:695). Current / Target tabs, -/+ and a slider.
// Saving the current weight also adds it to the weight history; both recalculate the
// calorie target when it is on Auto.

import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Segmented, StepperButton } from '@/components/ui/Controls';
import { useAuth } from '@/context/AuthContext';
import { formatWeight, LB_PER_KG, relativeDay, weightValue } from '@/src/lib/format';
import { useData } from '@/src/state/DataContext';
import { colors, fonts } from '@/src/theme';

export type WeightKind = 'current' | 'target';

const MIN_KG = 30;
const MAX_KG = 120;

type Props = { visible: boolean; kind: WeightKind; onClose: () => void };

/** Mounted only while open, so it starts from the saved weight every time. */
export function WeightSheet(props: Props) {
  return props.visible ? <WeightSheetInner {...props} /> : null;
}

function WeightSheetInner({ visible, kind, onClose }: Props) {
  const { profile, saveProfile } = useAuth();
  const { settings, weights, logWeight } = useData();
  const unit = settings.weightUnit;
  const initialFor = (k: WeightKind) => (k === 'current' ? profile?.currentWeight : profile?.targetWeight) ?? 50;
  const [tab, setTab] = useState<WeightKind>(kind);
  const [kg, setKg] = useState(() => initialFor(kind));

  const step = unit === 'kg' ? 0.5 : 1 / LB_PER_KG;
  const clamp = (v: number) => Math.min(MAX_KG, Math.max(MIN_KG, Math.round(v * 10) / 10));
  const last = [...weights].reverse()[0];

  const save = async () => {
    if (tab === 'current') {
      await saveProfile({ currentWeight: kg });
      logWeight(kg);
    } else {
      await saveProfile({ targetWeight: kg });
    }
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Update Weight" footer={<Button label="Save" onPress={save} />}>
      <Segmented
        options={[
          { value: 'current', label: 'Current weight' },
          { value: 'target', label: 'Target weight' },
        ]}
        value={tab}
        onChange={(t) => {
          setTab(t);
          setKg(initialFor(t));
        }}
      />
      <View style={styles.valueRow}>
        <StepperButton sign="-" onPress={() => setKg((v) => clamp(v - step))} disabled={kg <= MIN_KG} />
        <View style={styles.value} accessibilityLiveRegion="polite">
          <Text style={styles.number} adjustsFontSizeToFit numberOfLines={1}>
            {weightValue(kg, unit).toFixed(1)}
          </Text>
          <Text style={styles.unit}>{unit}</Text>
        </View>
        <StepperButton sign="+" onPress={() => setKg((v) => clamp(v + step))} disabled={kg >= MAX_KG} />
      </View>
      <Slider
        minimumValue={MIN_KG}
        maximumValue={MAX_KG}
        step={0.5}
        value={kg}
        onValueChange={(v) => setKg(clamp(v))}
        minimumTrackTintColor={colors.green}
        maximumTrackTintColor={colors.chipGrey}
        thumbTintColor={colors.green}
        accessibilityLabel={`${tab === 'current' ? 'Current' : 'Target'} weight`}
      />
      <View style={styles.range}>
        <Text style={styles.small}>{formatWeight(MIN_KG, unit)}</Text>
        <Text style={styles.small}>{formatWeight(MAX_KG, unit)}</Text>
      </View>
      {tab === 'current' && last ? (
        <Text style={[styles.small, { marginTop: 14 }]}>
          Last updated {relativeDay(last.date).toLowerCase()} · {formatWeight(last.kg, unit)}
        </Text>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  valueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 26, paddingHorizontal: 16 },
  value: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexShrink: 1 },
  number: { fontFamily: fonts.bold, fontSize: 48, color: colors.black },
  unit: { fontFamily: fonts.semibold, fontSize: 18, color: colors.muted },
  range: { flexDirection: 'row', justifyContent: 'space-between' },
  small: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
});
