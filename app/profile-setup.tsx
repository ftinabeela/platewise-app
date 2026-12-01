// screen/profile-setup (Figma 130:238). First login only. The daily target recalculates live
// (Mifflin-St Jeor, docs/app-plan.md). Continue or Skip → Home.

import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BodyDetailsForm, parseBody, type BodyErrors, type BodyForm } from '@/components/BodyDetailsForm';
import { Button } from '@/components/ui/Button';
import { GradientText, TopBar } from '@/components/ui/Layout';
import { useAuth } from '@/context/AuthContext';
import { Icon } from '@/src/icons/Icon';
import { calcTargetCalories, DEFAULT_TARGET_CALORIES } from '@/src/lib/calories';
import { formatEnergy } from '@/src/lib/format';
import { colors, fonts, radius, shadow } from '@/src/theme';

export default function ProfileSetup() {
  const insets = useSafeAreaInsets();
  const { saveProfile, signOut } = useAuth();
  const [form, setForm] = useState<BodyForm>({ gender: null, age: '', height: '', currentWeight: '', targetWeight: '' });
  const [errors, setErrors] = useState<BodyErrors>({});
  const [busy, setBusy] = useState(false);

  const { values } = parseBody(form);
  const target = calcTargetCalories(values);

  const finish = async (skip: boolean) => {
    if (!skip) {
      const parsed = parseBody(form);
      setErrors(parsed.errors);
      if (Object.keys(parsed.errors).length) return;
    }
    setBusy(true);
    await saveProfile({
      ...(skip ? {} : parseBody(form).values),
      targetMode: 'auto',
      targetCalories: (skip ? null : target) ?? DEFAULT_TARGET_CALORIES,
      setupComplete: true,
    });
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <TopBar title="Step 2 of 2" onBack={() => void signOut()} style={styles.topBar} />
        <View style={styles.track}>
          <View style={styles.fill2} />
        </View>
        <View style={styles.body}>
          <GradientText style={{ fontSize: 36, lineHeight: 40 }}>{'Tell Us\nAbout You'}</GradientText>
          <Text style={styles.subtitle}>We use this to set your daily calorie target.</Text>

          <BodyDetailsForm form={form} onChange={setForm} errors={errors} />

          <View style={[styles.targetCard, shadow(4)]} accessibilityLiveRegion="polite">
            <View style={styles.targetTop}>
              <View style={styles.targetIcon}>
                <Icon name="dropGold" size={22} />
              </View>
              <View>
                <Text style={styles.targetLabel}>Your daily target</Text>
                <Text style={styles.targetValue}>{formatEnergy(target ?? DEFAULT_TARGET_CALORIES)}</Text>
              </View>
            </View>
            <Text style={styles.targetNote}>
              {target
                ? 'Worked out from your details. You can change it later in Settings.'
                : 'Fill in your details to work it out. Until then we use 2,000 kcal.'}
            </Text>
          </View>

          <Button label="Continue" onPress={() => finish(false)} loading={busy} style={{ marginTop: 10 }} />
          <Pressable onPress={() => finish(true)} disabled={busy} hitSlop={8} style={styles.skip} accessibilityRole="button">
            <Text style={styles.skipText}>Skip for now</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.white },
  topBar: { paddingBottom: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.chipGrey, marginHorizontal: 20, marginTop: 4, overflow: 'hidden' },
  fill2: { flex: 1, backgroundColor: colors.green },
  body: { paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  subtitle: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, marginTop: -4 },
  targetCard: { backgroundColor: colors.lightSage, borderRadius: radius.card, padding: 16, gap: 10, marginTop: 6 },
  targetTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  targetIcon: { width: 48, height: 46, borderRadius: 24, backgroundColor: '#F4F4EC', alignItems: 'center', justifyContent: 'center' },
  targetLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  targetValue: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
  targetNote: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  skip: { alignSelf: 'center', paddingVertical: 6 },
  skipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
});
