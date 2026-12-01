// screen/change-password (Figma 179:1964). Re-authenticates with the current password,
// then updates it. "Forgot your current password?" → Forgot Password.

import { router } from 'expo-router';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { AuthScaffold } from '@/components/AuthScaffold';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { auth } from '@/firebaseConfig';
import { authMessage } from '@/src/lib/authErrors';
import { colors, fonts } from '@/src/theme';

type Errors = Partial<Record<'current' | 'next' | 'confirm' | 'form', string>>;

export default function ChangePassword() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const e: Errors = {};
    if (!current) e.current = 'Enter your current password.';
    if (next.length < 6) e.next = 'Use at least 6 characters.';
    else if (next === current) e.next = 'Choose a different password.';
    if (confirm !== next) e.confirm = 'The passwords do not match.';
    setErrors(e);
    const user = auth.currentUser;
    if (Object.keys(e).length || !user?.email) return;
    setBusy(true);
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
      await updatePassword(user, next);
      Alert.alert('Password changed', 'Use your new password next time you log in.');
      router.back();
    } catch (err) {
      const code = (err as { code?: string }).code;
      setErrors(code === 'auth/invalid-credential' || code === 'auth/wrong-password' ? { current: 'Your current password is not right.' } : { form: authMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScaffold title="Change Password" panelText="Use at least 6 characters. You will stay logged in on this phone.">
      <Field label="Current password" placeholder="••••••••" password value={current} onChangeText={setCurrent} error={errors.current} autoComplete="current-password" />
      <Field label="New password" placeholder="At least 6 characters" password value={next} onChangeText={setNext} error={errors.next} autoComplete="new-password" />
      <Field label="Confirm new password" placeholder="••••••••" password value={confirm} onChangeText={setConfirm} error={errors.confirm} autoComplete="new-password" onSubmitEditing={save} />
      {errors.form ? <Text style={styles.error}>{errors.form}</Text> : null}
      <Button label="Save Password" onPress={save} loading={busy} style={{ marginTop: 14 }} />
      <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8} style={styles.linkWrap} accessibilityRole="link">
        <Text style={styles.link}>Forgot your current password?</Text>
      </Pressable>
    </AuthScaffold>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: fonts.medium, fontSize: 13, color: colors.red },
  linkWrap: { alignSelf: 'center', paddingVertical: 4 },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.green },
});
