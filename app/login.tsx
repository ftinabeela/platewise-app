// screen/login (Figma 130:160). Success → Home (the auth gate replaces the history).

import { router } from 'expo-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { AuthScaffold } from '@/components/AuthScaffold';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { auth } from '@/firebaseConfig';
import { authMessage, isEmail } from '@/src/lib/authErrors';
import { colors, fonts } from '@/src/theme';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    if (busy) return;
    if (!isEmail(email)) return setError('Enter the email you signed up with.');
    if (!password) return setError('Enter your password.');
    setError(null);
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e) {
      setError(authMessage(e));
      setBusy(false);
    }
  };

  return (
    <AuthScaffold greeting="Hi there!" heading={'Welcome\nBack'} plate="large" panelTitle="Log in to see your meals">
      <Field
        label="Email"
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <Field
        ref={passwordRef}
        label="Password"
        placeholder="••••••••"
        password
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
      />
      <View style={styles.forgotRow}>
        {error ? <Text style={styles.error}>{error}</Text> : <View />}
        <Pressable onPress={() => router.push({ pathname: '/forgot-password', params: { email } })} hitSlop={8} accessibilityRole="link">
          <Text style={styles.link}>Forgot password?</Text>
        </Pressable>
      </View>
      <Button label="Log In" onPress={submit} loading={busy} />
      <Text style={styles.or}>or</Text>
      <Button label="Create an account" variant="secondary" onPress={() => router.replace('/signup')} />
      <Text style={styles.privacy}>Your meals are private to your account.</Text>
    </AuthScaffold>
  );
}

const styles = StyleSheet.create({
  forgotRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  error: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.red },
  link: { fontFamily: fonts.semibold, fontSize: 12, color: colors.green },
  or: { alignSelf: 'center', fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  privacy: { alignSelf: 'center', fontFamily: fonts.medium, fontSize: 11, color: colors.muted, marginTop: 16 },
});
