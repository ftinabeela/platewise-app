import { View, TouchableOpacity, StyleSheet } from "react-native";
import {
  Home,
  Heart,
  ScanLine,
  MessageCircle,
  User,
} from "lucide-react-native";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";

const ICONS: Record<string, any> = {
  index: Home,
  favorite: Heart,
  scan: ScanLine,
  chat: MessageCircle,
  profile: User,
};

export default function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const Icon = ICONS[route.name] ?? Home;
          const isCenter = route.name === "scan";

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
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
              activeOpacity={12.0}
              style={isCenter ? styles.centerButton : styles.tabButton}
            >
              <Icon
                size={isCenter ? 28 : 22}
                color={isCenter ? "#1d1d1d" : isFocused ? "#838626" : "#080808"}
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
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    alignItems: "center",
  },
  bar: {
    flexDirection: "row",
    backgroundColor: "#8bbc9571",
    borderRadius: 40,
    height: 64,
    width: "100%",
    alignItems: "center",
    justifyContent: "space-around",
    // shadowColor: "#2c2c2c",
    // shadowOpacity: 0.05,
    // shadowRadius: 12,
    // shadowOffset: { width: 0, height: 4 },
    // elevation: 3
  },
  tabButton: {
    padding: 10,
    
  },
  centerButton: {
    backgroundColor: "#d5d38f",
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -28, // this is what makes it "pop" above the bar
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 8,
  },
});