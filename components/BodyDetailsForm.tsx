// Gender, age, height and weights (Profile Setup and Profile). The parent keeps the values
// as text so people can type freely; numbers are parsed when saving.

import { StyleSheet, View } from 'react-native';

import { Segmented } from '@/components/ui/Controls';
import { Field } from '@/components/ui/Field';
import { SectionLabel } from '@/components/ui/Layout';
import type { Gender } from '@/src/lib/calories';

export type BodyForm = {
  gender: Gender | null;
  age: string;
  height: string;
  currentWeight: string;
  targetWeight: string;
};

export type BodyErrors = Partial<Record<keyof BodyForm, string>>;

const num = (s: string) => {
  const n = Number(s.replace(',', '.'));
  return s.trim() && Number.isFinite(n) ? n : null;
};

/** Parses the form; returns errors for values outside sensible ranges. */
export function parseBody(f: BodyForm, weightUnit: 'kg' | 'lb' = 'kg') {
  const toKg = (v: number | null) => (v == null ? null : weightUnit === 'lb' ? Math.round((v / 2.20462) * 10) / 10 : v);
  const values = {
    gender: f.gender,
    age: num(f.age),
    height: num(f.height),
    currentWeight: toKg(num(f.currentWeight)),
    targetWeight: toKg(num(f.targetWeight)),
  };
  const errors: BodyErrors = {};
  if (values.age != null && (values.age < 13 || values.age > 100)) errors.age = '13 to 100';
  if (values.height != null && (values.height < 100 || values.height > 230)) errors.height = '100 to 230 cm';
  if (values.currentWeight != null && (values.currentWeight < 25 || values.currentWeight > 250)) errors.currentWeight = '25 to 250 kg';
  if (values.targetWeight != null && (values.targetWeight < 25 || values.targetWeight > 250)) errors.targetWeight = '25 to 250 kg';
  return { values, errors };
}

export function BodyDetailsForm({
  form,
  onChange,
  errors = {},
  weightUnit = 'kg',
}: {
  form: BodyForm;
  onChange: (f: BodyForm) => void;
  errors?: BodyErrors;
  weightUnit?: 'kg' | 'lb';
}) {
  const set = (k: keyof BodyForm) => (v: string) => onChange({ ...form, [k]: v.replace(/[^0-9.,]/g, '') });
  return (
    <View style={styles.wrap}>
      <SectionLabel style={{ fontSize: 12, marginTop: 0 }}>Gender</SectionLabel>
      <Segmented
        options={[
          { value: 'female', label: 'Female' },
          { value: 'male', label: 'Male' },
        ]}
        value={form.gender ?? ('' as 'female')}
        onChange={(g) => onChange({ ...form, gender: g })}
        style={{ marginTop: -6 }}
      />
      <View style={styles.pair}>
        <Field label="Age" placeholder="22" keyboardType="number-pad" value={form.age} onChangeText={set('age')} error={errors.age} containerStyle={styles.half} />
        <Field
          label="Height (cm)"
          placeholder="158"
          keyboardType="decimal-pad"
          value={form.height}
          onChangeText={set('height')}
          error={errors.height}
          containerStyle={styles.half}
        />
      </View>
      <View style={styles.pair}>
        <Field
          label={`Current weight (${weightUnit})`}
          placeholder={weightUnit === 'kg' ? '40' : '88'}
          keyboardType="decimal-pad"
          value={form.currentWeight}
          onChangeText={set('currentWeight')}
          error={errors.currentWeight}
          containerStyle={styles.half}
        />
        <Field
          label={`Target weight (${weightUnit})`}
          placeholder={weightUnit === 'kg' ? '55' : '121'}
          keyboardType="decimal-pad"
          value={form.targetWeight}
          onChangeText={set('targetWeight')}
          error={errors.targetWeight}
          containerStyle={styles.half}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
});
