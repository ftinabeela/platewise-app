// Placeholder Landing screen so the auth gate has somewhere to send logged-out users.
// The Figma design ("Landing", 130:119) replaces this in the feat/auth pull request.

import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, radius } from '@/src/theme';

export default function Landing() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.title}>PlateWise</Text>
        <Text style={styles.subtitle}>Snap your meal, see what is on your plate.</Text>
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.primary} onPress={() => router.push('/login')}>
          <Text style={styles.primaryText}>Log In</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={() => router.push('/signup')}>
          <Text style={styles.secondaryText}>Sign Up</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.sage, padding: 24 },
  hero: { flex: 1, justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 40, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, marginTop: 8 },
  actions: { gap: 12, paddingBottom: 12 },
  primary: {
    backgroundColor: colors.darkButton,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
  secondary: {
    backgroundColor: colors.cream,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
});
