import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/src/state/AuthContext';
import { colors } from '@/src/theme';

// Placeholder. Rebuild from the Figma "User Profile" design (weight, target calories, nutrition chart).
export default function Profile() {
  const { user, signOut } = useAuth();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.content}>
        <Text style={styles.heading}>Profile</Text>
        <Text style={styles.muted}>{user?.email}</Text>

        <Pressable style={styles.button} onPress={signOut}>
          <Text style={styles.buttonText}>Log out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 24, gap: 12 },
  heading: { fontSize: 24, fontWeight: '700', color: colors.dark },
  muted: { color: colors.muted, fontSize: 16 },
  button: { marginTop: 16, backgroundColor: colors.dark, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
