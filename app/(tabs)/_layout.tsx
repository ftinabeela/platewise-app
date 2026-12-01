import { Tabs } from 'expo-router';

import Header from '@/components/Header';
import CustomTabBar from '@/components/customTabBar';

// Tabs (API contract v0.2, decision 6): Home, Favourites, Scan (centre), Settings.
// Chat keeps its route but is hidden from the tab bar.
export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ header: () => <Header />, headerTitleAlign: 'center' }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="favorite" />
      <Tabs.Screen name="scan" options={{ headerShown: false }} />
      <Tabs.Screen name="chat" options={{ href: null }} />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
