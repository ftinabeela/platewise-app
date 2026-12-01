// screen/profile (Figma 147:728). From the header avatar or the Settings profile card.
// Edit name and body details; email is read-only. Save recalculates targetCalories (Auto).

import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BodyDetailsForm, parseBody, type BodyErrors, type BodyForm } from '@/components/BodyDetailsForm';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { CreamPanel, TopBar } from '@/components/ui/Layout';
import { useAuth } from '@/context/AuthContext';
import { calcTargetCalories } from '@/src/lib/calories';
import { formatEnergy, weightValue } from '@/src/lib/format';
import { useData } from '@/src/state/DataContext';
import { colors, fonts } from '@/src/theme';

const str = (n: number | null | undefined) => (n == null ? '' : String(n));

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { user, profile, saveProfile } = useAuth();
  const { settings, logWeight } = useData();
  const unit = settings.weightUnit;
  const [name, setName] = useState(profile?.username ?? '');
  const [form, setForm] = useState<BodyForm>({
    gender: profile?.gender ?? null,
    age: str(profile?.age),
    height: str(profile?.height),
    currentWeight: profile?.currentWeight != null ? String(weightValue(profile.currentWeight, unit)) : '',
    targetWeight: profile?.targetWeight != null ? String(weightValue(profile.targetWeight, unit)) : '',
  });
  const [errors, setErrors] = useState<BodyErrors>({});
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const parsed = parseBody(form, unit);
  const preview = profile?.targetMode === 'manual' ? profile.targetCalories : (calcTargetCalories(parsed.values) ?? profile?.targetCalories ?? 2000);

  const save = async () => {
    setErrors(parsed.errors);
    setNameError(name.trim() ? null : 'Enter your name.');
    if (Object.keys(parsed.errors).length || !name.trim()) return;
    setBusy(true);
    const weightChanged = parsed.values.currentWeight != null && parsed.values.currentWeight !== profile?.currentWeight;
    await saveProfile({ username: name.trim(), ...parsed.values });
    if (weightChanged && parsed.values.currentWeight != null) logWeight(parsed.values.currentWeight);
    setBusy(false);
    setSaved(true);
    setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/')), 400);
  };

  const initial = (name.trim() || profile?.username || '?')[0].toUpperCase();

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <TopBar title="Profile" />
        <View style={styles.head}>
          <View style={styles.avatar}>
            <Text style={styles.initial}>{initial}</Text>
          </View>
          <Text style={styles.name}>{profile?.username}</Text>
        </View>
        <CreamPanel style={[styles.panel, { paddingBottom: insets.bottom + 28 }]}>
          <Field label="Name" value={name} onChangeText={setName} autoCapitalize="words" error={nameError} placeholder="Your name" />
          <Field label="Email (cannot be changed)" value={user?.email ?? ''} editable={false} />
          <BodyDetailsForm form={form} onChange={setForm} errors={errors} weightUnit={unit} />
          <Text style={styles.note}>
            {profile?.targetMode === 'manual'
              ? `Your daily calorie target is set by hand (${formatEnergy(preview, settings.energyUnit)}). Change it in Settings.`
              : `Your daily calorie target (${formatEnergy(preview, settings.energyUnit)}) is recalculated when you save.`}
          </Text>
          <Button label={saved ? 'Saved ✓' : 'Save Changes'} onPress={save} loading={busy} />
        </CreamPanel>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.white },
  head: { alignItems: 'center', gap: 10, paddingTop: 4, paddingBottom: 24 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.bold, fontSize: 32, color: colors.black },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.black },
  panel: { flexGrow: 1, gap: 14 },
  note: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
});
