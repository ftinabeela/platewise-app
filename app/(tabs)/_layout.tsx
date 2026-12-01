import { Tabs } from 'expo-router';

import CustomTabBar from '@/components/customTabBar';

// Tabs (docs/figma-map.md): Home, Favourites, Scan (centre), Analytics, Settings.
// Analytics replaces Chat; the Chat route is kept but hidden from the tab bar.
export default function TabLayout() {
  return (
    <Tabs tabBar={(props) => <CustomTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="favorite" />
      <Tabs.Screen name="scan" />
      <Tabs.Screen name="analytics" />
      <Tabs.Screen name="settings" />
      <Tabs.Screen name="chat" options={{ href: null }} />
    </Tabs>
  );
}
