import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/src/state/AuthContext';
import { colors, shadow } from '@/src/theme';

// Placeholder home screen. Rebuild this from the Figma "Main Page" design.
export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const name = user?.email?.split('@')[0] ?? 'there';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.content}>
        <Text style={styles.hi}>Hi, {name}!</Text>
        <Text style={styles.title}>Let's check your meal together</Text>

        <Pressable style={[styles.scan, shadow(3)]} onPress={() => router.push('/scan')}>
          <Text style={styles.scanText}>Scan a meal</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
  hi: { fontSize: 16, color: colors.muted },
  title: { fontSize: 32, fontWeight: '600', color: colors.dark },
  scan: {
    marginTop: 24,
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 22,
    alignItems: 'center',
  },
  scanText: { fontSize: 18, fontWeight: '600', color: colors.dark },
});
