// Settings tab. The Figma "Settings" screen (132:320) replaces this in feat/dashboard-settings.
// Log Out is here now so the auth gate can be tested end to end.

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius } from '@/src/theme';

const Settings = () => {
  const { user, signOut } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>
      {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
      <Pressable style={styles.button} onPress={signOut}>
        <Text style={styles.buttonText}>Log Out</Text>
      </Pressable>
    </View>
  );
};

export default Settings;

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 24 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.text },
  email: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  button: {
    backgroundColor: colors.darkButton,
    borderRadius: radius.pill,
    paddingVertical: 12,
    paddingHorizontal: 32,
    marginTop: 12,
  },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
});
