// screen/profile (Figma 147:728). From the header avatar or the Settings profile card.
// Edit name, profile picture and body details; email is read-only. Save recalculates
// targetCalories (Auto). Tap the picture to choose, take or remove one.

import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BodyDetailsForm, parseBody, type BodyErrors, type BodyForm } from '@/components/BodyDetailsForm';
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { CreamPanel, TopBar } from '@/components/ui/Layout';
import { useAuth } from '@/context/AuthContext';
import { chooseAvatar, deleteAvatarFile, type AvatarSource } from '@/src/lib/avatar';
import { calcTargetCalories } from '@/src/lib/calories';
import { formatEnergy, weightValue } from '@/src/lib/format';
import { useData } from '@/src/state/DataContext';
import { colors, fonts } from '@/src/theme';

const str = (n: number | null | undefined) => (n == null ? '' : String(n));

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { user, profile, saveProfile } = useAuth();
  const { settings, logWeight, updateSettings } = useData();
  const [photoSheet, setPhotoSheet] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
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

  const pickPhoto = async (source: AvatarSource) => {
    setPhotoSheet(false);
    if (!user) return;
    setPhotoBusy(true);
    // iOS cannot open the picker while the sheet is still closing.
    await new Promise((r) => setTimeout(r, 450));
    try {
      const uri = await chooseAvatar(user.uid, source);
      if (uri) {
        deleteAvatarFile(settings.avatarUri);
        updateSettings({ avatarUri: uri });
      }
    } catch (e) {
      if (e instanceof Error && e.message === 'camera-denied') {
        Alert.alert('Camera access needed', 'Allow camera access in Settings to take a profile picture.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]);
      } else {
        Alert.alert('Could not use that photo', 'Please try another one.');
      }
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = () => {
    setPhotoSheet(false);
    deleteAvatarFile(settings.avatarUri);
    updateSettings({ avatarUri: null });
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <TopBar title="Profile" />
        <View style={styles.head}>
          <Pressable
            onPress={() => setPhotoSheet(true)}
            disabled={photoBusy}
            accessibilityRole="button"
            accessibilityLabel={settings.avatarUri ? 'Change profile picture' : 'Add a profile picture'}
            style={({ pressed }) => pressed && { opacity: 0.8 }}
          >
            {settings.avatarUri ? (
              <Avatar size={84} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.initial}>{initial}</Text>
              </View>
            )}
            <View style={styles.editBadge}>
              {photoBusy ? <ActivityIndicator size="small" color={colors.white} /> : <Text style={styles.editText}>✎</Text>}
            </View>
          </Pressable>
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

      <BottomSheet visible={photoSheet} onClose={() => setPhotoSheet(false)} title="Profile picture" subtitle="Saved on this phone only for now.">
        <View style={{ gap: 10 }}>
          <Button label="Choose from photos" onPress={() => pickPhoto('library')} />
          <Button label="Take a photo" variant="secondary" onPress={() => pickPhoto('camera')} />
          {settings.avatarUri ? (
            <Pressable onPress={removePhoto} style={styles.remove} accessibilityRole="button">
              <Text style={styles.removeText}>Remove picture</Text>
            </Pressable>
          ) : null}
        </View>
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.white },
  head: { alignItems: 'center', gap: 10, paddingTop: 4, paddingBottom: 24 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.bold, fontSize: 32, color: colors.black },
  editBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.darkButton,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  remove: { alignSelf: 'center', paddingVertical: 10 },
  removeText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.red },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.black },
  panel: { flexGrow: 1, gap: 14 },
  note: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
});
