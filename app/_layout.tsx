import { Stack, Tabs } from "expo-router";
import { AuthProvider} from "./context/AuthContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {/* <Stack.Screen
        name="index"
        options={{
          headerTitle: "PlateWise",
        }}
      />
      <Stack.Screen
        name="about"
        options={{
          headerTitle: "About",
        }}
      /> */}
        <Stack.Screen name="index" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="(tabs)" />
        {/* <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        /> */}
      </Stack>
    </AuthProvider>
  );
}
