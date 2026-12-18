// PW/Tab Bar: Home, Favourites, Scan (raised gold centre button), Analytics, Settings.
// The active tab gets an olive dot. Hidden on the Scanner, which has its own controls.

import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldCircle } from '@/components/ui/Controls';
import { Icon, type IconName } from '@/src/icons/Icon';
import { TAB_BAR_HEIGHT } from '@/src/lib/responsive';
import { colors } from '@/src/theme';

const TABS: Record<string, { icon: IconName; w: number; h: number; label: string }> = {
  index: { icon: 'tabHome', w: 27, h: 26, label: 'Home' },
  favorite: { icon: 'tabFavourites', w: 25, h: 22, label: 'Favourites' },
  analytics: { icon: 'tabAnalytics', w: 28, h: 28, label: 'Analytics' },
  settings: { icon: 'tabSettings', w: 24, h: 24, label: 'Settings' },
};

/**
 * Android resizes the window when the keyboard opens, which lifts this absolutely positioned bar
 * on top of the keyboard (for example while typing in the Home search field). The bar stays put at
 * the bottom by being hidden while the keyboard is open. iOS does not resize, so nothing changes there.
 */
function useAndroidKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

export default function CustomTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardOpen = useAndroidKeyboardOpen();
  const focused = state.routes[state.index];
  if (focused?.name === 'scan' || keyboardOpen) return null;

  // Android phones with on-screen buttons need the bar lifted above them.
  const extra = Math.max(0, insets.bottom - 34);

  return (
    <View style={[styles.bar, { height: TAB_BAR_HEIGHT + extra }]} accessibilityRole="tablist">
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          // Expo Router turns `href: null` into `hidden: true` (Chat is hidden this way).
          if (descriptors[route.key]?.options.hidden) return null;

          const isFocused = state.index === index;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) navigateToTab(route.key);
          };

          if (route.name === 'scan') {
            return (
              <View key={route.key} style={styles.scanSlot}>
                <GoldCircle size={78} onPress={onPress} label="Scan a meal">
                  <Icon name="tabScan" width={43} height={39} />
                </GoldCircle>
              </View>
            );
          }

          const tab = TABS[route.name];
          if (!tab) return null;
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.tab}
              hitSlop={4}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isFocused }}
            >
              <Icon name={tab.icon} width={tab.w} height={tab.h} />
              <View style={[styles.dot, { opacity: isFocused ? 1 : 0 }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: -10,
    right: -10,
    bottom: 0,
    backgroundColor: colors.sage,
    borderTopLeftRadius: 64,
    borderTopRightRadius: 64,
  },
  row: {
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-evenly',
    paddingHorizontal: 22,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  tab: { width: 56, height: 56, marginTop: 26, alignItems: 'center', justifyContent: 'center', gap: 8 },
  scanSlot: { marginTop: 10, marginHorizontal: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.olive },
});
