import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Heart, Home, ScanLine, Settings, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { colors, shadow } from '@/src/theme';

const ICONS: Record<string, LucideIcon> = {
  index: Home,
  favorite: Heart,
  scan: ScanLine,
  profile: Settings,
};

export default function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          // Expo Router turns `href: null` into `tabBarItemStyle: { display: 'none' }`.
          // A custom tab bar has to honour that itself (this is how the Chat tab is hidden).
          const itemStyle = StyleSheet.flatten(descriptors[route.key]?.options.tabBarItemStyle);
          if (itemStyle?.display === 'none') return null;

          const isFocused = state.index === index;
          const Icon = ICONS[route.name] ?? Home;
          const isCenter = route.name === 'scan';

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              style={isCenter ? styles.centerButton : styles.tabButton}
            >
              <Icon
                size={isCenter ? 28 : 22}
                color={isCenter ? colors.white : isFocused ? colors.green : colors.text}
                strokeWidth={2}
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.sage,
    borderRadius: 40,
    height: 64,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabButton: {
    padding: 10,
  },
  centerButton: {
    backgroundColor: colors.darkButton,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28, // lifts the Scan button above the bar
    ...shadow(4),
  },
});
