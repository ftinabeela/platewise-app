// screen/signup (Figma 130:198). Creates the account and users/{uid} (username, email);
// the auth gate then opens Profile Setup.

import { router } from 'expo-router';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, type TextInputInstance } from 'react-native';

import { AuthScaffold } from '@/components/AuthScaffold';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { setPendingUsername } from '@/context/AuthContext';
import { auth } from '@/firebaseConfig';
import { authMessage, isEmail } from '@/src/lib/authErrors';
import { colors, fonts } from '@/src/theme';

type Errors = Partial<Record<'username' | 'email' | 'password' | 'confirm' | 'form', string>>;

export default function Signup() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    if (busy) return;
    const next: Errors = {};
    if (!username.trim()) next.username = 'Choose a username.';
    if (!isEmail(email)) next.email = 'Enter a valid email.';
    if (password.length < 6) next.password = 'Use at least 6 characters.';
    if (confirm !== password) next.confirm = 'The passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      setPendingUsername(username.trim());
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: username.trim() }).catch(() => undefined);
    } catch (e) {
      setPendingUsername(null);
      setErrors({ form: authMessage(e) });
      setBusy(false);
    }
  };

  return (
    <AuthScaffold heading={'Create Your\nAccount'} headingSize={36} subtitle="Start tracking local meals in one photo.">
      <Field
        label="Username"
        placeholder="Dina"
        autoCapitalize="words"
        autoComplete="username"
        returnKeyType="next"
        value={username}
        onChangeText={setUsername}
        error={errors.username}
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <Field
        ref={emailRef}
        label="Email"
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <Field
        ref={passwordRef}
        label="Password"
        placeholder="At least 6 characters"
        password
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <Field
        ref={confirmRef}
        label="Confirm password"
        placeholder="••••••••"
        password
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        onSubmitEditing={submit}
      />
      {errors.form ? <Text style={styles.error}>{errors.form}</Text> : null}
      <Button label="Create Account" onPress={submit} loading={busy} style={{ marginTop: 14 }} />
      <Pressable onPress={() => router.replace('/login')} hitSlop={8} style={styles.linkWrap} accessibilityRole="link">
        <Text style={styles.link}>Already have an account? Log In</Text>
      </Pressable>
    </AuthScaffold>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: fonts.medium, fontSize: 13, color: colors.red },
  linkWrap: { alignSelf: 'center', paddingVertical: 4 },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.green },
});
