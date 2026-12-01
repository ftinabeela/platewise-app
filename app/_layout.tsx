import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { DataProvider } from '@/src/state/DataContext';
import { ScanProvider } from '@/src/state/ScanContext';
import { colors } from '@/src/theme';

/**
 * Auth gate (docs/figma-map.md flow map):
 * - logged out: Landing, Log In, Sign Up (and Forgot Password);
 * - logged in, first time: Profile Setup;
 * - logged in: the tabs and every other screen.
 * When the user logs in, finishes setup or logs out, Expo Router moves them to the right place.
 */
function RootStack() {
  const { user, loading, needsSetup } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  if (loading || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.green} />
      </View>
    );
  }

  const loggedIn = user !== null;
  const inApp = loggedIn && !needsSetup;
  const home = needsSetup ? '/profile-setup' : '/';

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={!loggedIn} redirectTo={home}>
        <Stack.Screen name="landing" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
      </Stack.Protected>

      <Stack.Protected guard={loggedIn && needsSetup} redirectTo={loggedIn ? '/' : '/landing'}>
        <Stack.Screen name="profile-setup" options={{ gestureEnabled: false }} />
      </Stack.Protected>

      <Stack.Protected guard={inApp} redirectTo={needsSetup ? '/profile-setup' : '/landing'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="scan-result" options={{ gestureEnabled: false }} />
        <Stack.Screen name="journal" />
        <Stack.Screen name="meal/[id]" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="about-estimates" />
        <Stack.Screen name="change-password" />
        <Stack.Screen
          name="notifications"
          options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }}
        />
      </Stack.Protected>

      {/* Reachable logged in (Change Password) and logged out (Log In). */}
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <DataProvider>
          <ScanProvider>
            <StatusBar style="dark" />
            <RootStack />
          </ScanProvider>
        </DataProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
