// tab/settings (Figma 147:541), opened by the settings icon in the tab bar.
// (The file is settings.tsx, not profile.tsx as the map says, because app/profile.tsx is the
// Profile screen and two files cannot both be "/profile".)

import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CalorieTargetSheet, MacroTargetsSheet, ReminderTimesSheet, UnitsSheet } from '@/components/SettingsSheets';
import { Avatar } from '@/components/ui/Avatar';
import { SettingsRow } from '@/components/ui/Controls';
import { AppHeader, SectionLabel } from '@/components/ui/Layout';
import { useAuth } from '@/context/AuthContext';
import { MOCK_SCENARIOS, USE_MOCK, type MockScenario } from '@/src/config';
import { Icon } from '@/src/icons/Icon';
import { shareMealsCsv } from '@/src/lib/exportCsv';
import { energyValue, shortClock } from '@/src/lib/format';
import { useTabBarSpace } from '@/src/lib/responsive';
import { useData } from '@/src/state/DataContext';
import { colors, fonts, radius, shadow } from '@/src/theme';

type Sheet = 'calories' | 'macros' | 'reminders' | 'units' | null;

const SCENARIO_LABEL: Record<MockScenario, string> = {
  nasi_lemak: 'Nasi lemak (partial)',
  rice_and_egg: 'Rice & egg',
  partial: 'Rice + unknown',
  empty: 'No food found',
};

export default function Settings() {
  const { user, profile, signOut } = useAuth();
  const { settings, updateSettings, meals, resetSampleData, clearAllData } = useData();
  const bottomSpace = useTabBarSpace();
  const [sheet, setSheet] = useState<Sheet>(null);

  const t = settings.reminderTimes;
  const reminderText = (['breakfast', 'lunch', 'snack', 'dinner'] as const)
    .filter((k) => t[k].enabled)
    .map((k) => shortClock(t[k].time))
    .join(' · ');

  const exportCsv = async () => {
    if (meals.length === 0) return Alert.alert('Nothing to export', 'Save a meal first.');
    try {
      const ok = await shareMealsCsv(meals);
      if (!ok) Alert.alert('Sharing is not available', 'This device cannot open the share sheet.');
    } catch (e) {
      Alert.alert('Export failed', String(e));
    }
  };

  const nextScenario = () => {
    const i = MOCK_SCENARIOS.indexOf(settings.mockScenario);
    updateSettings({ mockScenario: MOCK_SCENARIOS[(i + 1) % MOCK_SCENARIOS.length] });
  };

  const confirm = (title: string, body: string, action: string, run: () => void) =>
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel' },
      { text: action, style: 'destructive', onPress: run },
    ]);

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        <Text style={styles.title} accessibilityRole="header">
          Settings
        </Text>

        <Pressable onPress={() => router.push('/profile')} style={({ pressed }) => [styles.profileCard, shadow(4), pressed && { opacity: 0.8 }]} accessibilityRole="button">
          {settings.avatarUri ? (
            <Avatar size={52} />
          ) : (
            <View style={styles.avatar}>
              <Icon name="userProfile01" size={26} />
            </View>
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name} numberOfLines={1}>
              {profile?.username ?? 'You'}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user?.email}
            </Text>
            <Text style={styles.edit}>View and edit profile</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <SectionLabel>Goals</SectionLabel>
        <SettingsRow
          icon="drop"
          label="Daily calorie target"
          value={`${profile?.targetMode === 'manual' ? 'Manual' : 'Auto'} · ${energyValue(profile?.targetCalories ?? 2000, settings.energyUnit).toLocaleString('en-US')} ${settings.energyUnit}`}
          onPress={() => setSheet('calories')}
        />
        <SettingsRow
          icon="iconMacro"
          label="Macro targets"
          value={`${settings.macroTargets.carbs} / ${settings.macroTargets.fat} / ${settings.macroTargets.protein} %`}
          onPress={() => setSheet('macros')}
        />

        <SectionLabel>Reminders</SectionLabel>
        <SettingsRow icon="iconAlarm" label="Meal reminders" toggle={{ value: settings.reminders, onChange: (v) => updateSettings({ reminders: v }) }} />
        <SettingsRow icon="iconSliders" label="Reminder times" value={reminderText || 'All off'} onPress={() => setSheet('reminders')} />
        <SettingsRow icon="iconSaladSm" label="Daily tips" toggle={{ value: settings.dailyTips, onChange: (v) => updateSettings({ dailyTips: v }) }} />

        <SectionLabel>Scanning</SectionLabel>
        <SettingsRow icon="iconScanSm" label="Show detection boxes" toggle={{ value: settings.showBoxes, onChange: (v) => updateSettings({ showBoxes: v }) }} />
        <SettingsRow
          icon="iconGauge"
          label="Check low-confidence foods"
          toggle={{ value: settings.checkLowConfidence, onChange: (v) => updateSettings({ checkLowConfidence: v }) }}
        />
        <SettingsRow icon="iconScanSm" label="Save meal photos · Coming soon" dimmed toggle={{ value: false, onChange: () => undefined, disabled: true }} />
        {USE_MOCK ? (
          <SettingsRow icon="iconScanSm" label="Mock result (testing)" value={SCENARIO_LABEL[settings.mockScenario]} onPress={nextScenario} />
        ) : null}

        <SectionLabel>Units</SectionLabel>
        <SettingsRow icon="iconUnits" label="Weight" value={settings.weightUnit} onPress={() => setSheet('units')} />
        <SettingsRow icon="iconUnits" label="Energy" value={settings.energyUnit} onPress={() => setSheet('units')} />

        <SectionLabel>Data & privacy</SectionLabel>
        <SettingsRow icon="iconExport" label="Export meal history" value="CSV" onPress={exportCsv} />
        <SettingsRow
          icon="iconExport"
          label="Reset sample data"
          onPress={() => confirm('Reset sample data?', 'Your meals and notifications on this phone are replaced with the sample meals.', 'Reset', resetSampleData)}
        />
        <SettingsRow
          icon="trash"
          label="Clear all meals"
          onPress={() => confirm('Clear all meals?', 'Every meal, notification and weight entry on this phone is deleted. This cannot be undone.', 'Clear', clearAllData)}
        />

        <SectionLabel>About</SectionLabel>
        <SettingsRow icon="iconSaladSm" label="How PlateWise estimates" onPress={() => router.push('/about-estimates')} />
        <SettingsRow icon="iconUnits" label="App version" value="1.0 · FYP prototype" />

        <SectionLabel>Account</SectionLabel>
        <SettingsRow icon="iconLock" label="Change password" onPress={() => router.push('/change-password')} />
        <SettingsRow
          icon="iconLogout"
          label="Log out"
          danger
          chevron={false}
          onPress={() => confirm('Log out?', 'You can log in again with your email and password.', 'Log out', () => void signOut())}
        />
      </ScrollView>

      <CalorieTargetSheet visible={sheet === 'calories'} onClose={() => setSheet(null)} />
      <MacroTargetsSheet visible={sheet === 'macros'} onClose={() => setSheet(null)} />
      <ReminderTimesSheet visible={sheet === 'reminders'} onClose={() => setSheet(null)} />
      <UnitsSheet visible={sheet === 'units'} onClose={() => setSheet(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 20, paddingTop: 10, gap: 8, width: '100%', maxWidth: 600, alignSelf: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
  profileCard: {
    backgroundColor: colors.sage,
    borderRadius: radius.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 4,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.whiteGlass, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.black },
  email: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  edit: { fontFamily: fonts.semibold, fontSize: 12, color: colors.green },
  chevron: { fontFamily: fonts.medium, fontSize: 22, color: colors.muted },
});
