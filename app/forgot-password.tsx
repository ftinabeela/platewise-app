// screen/forgot-password (Figma 145:376). Always shows the same message, so the screen
// never reveals whether an email has an account.

import { router, useLocalSearchParams } from 'expo-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthScaffold } from '@/components/AuthScaffold';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { auth } from '@/firebaseConfig';
import { isEmail } from '@/src/lib/authErrors';
import { colors, fonts, radius } from '@/src/theme';

export default function ForgotPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? auth.currentUser?.email ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const send = async () => {
    if (!isEmail(email)) return setError('Enter a valid email.');
    setError(null);
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      // Same message either way (see note at the top).
    }
    setBusy(false);
    setSent(true);
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  return (
    <AuthScaffold
      heading={'Reset Your\nPassword'}
      plate="small"
      panelTitle="Forgot your password?"
      panelText="Enter the email you signed up with. We will send you a link to set a new password."
      onBack={back}
    >
      <Field
        label="Email"
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setSent(false);
        }}
        error={error}
        returnKeyType="send"
        onSubmitEditing={send}
      />
      {sent ? (
        <View style={styles.sent} accessibilityLiveRegion="polite">
          <Text style={styles.sentText}>If an account exists for {email.trim()}, we sent a link to reset the password. Check your inbox and spam folder.</Text>
        </View>
      ) : null}
      <Button label={sent ? 'Send Again' : 'Send Reset Link'} onPress={send} loading={busy} style={{ marginTop: 18 }} />
      <Pressable onPress={back} hitSlop={8} style={styles.linkWrap} accessibilityRole="link">
        <Text style={styles.link}>{auth.currentUser ? 'Back' : 'Back to Log In'}</Text>
      </Pressable>
    </AuthScaffold>
  );
}

const styles = StyleSheet.create({
  sent: { backgroundColor: colors.lightSage, borderRadius: radius.card, padding: 14 },
  sentText: { fontFamily: fonts.medium, fontSize: 13, color: colors.black, lineHeight: 18 },
  linkWrap: { alignSelf: 'center', paddingVertical: 4 },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.green },
});
