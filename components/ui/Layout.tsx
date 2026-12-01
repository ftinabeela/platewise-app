// Screen-level pieces: gradient headings, PW/Header, the back-arrow top bar, the cream
// bottom panel and the photo placeholder.

import RNMaskedView from '@react-native-masked-view/masked-view';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { CircleButton } from '@/components/ui/Controls';
import { Icon } from '@/src/icons/Icon';
import { useData } from '@/src/state/DataContext';
import { colors, fonts, headingGradient, radius, shadow } from '@/src/theme';

// The library's own type definitions do not match React Native 0.88's stricter types (SDK 58),
// although the component itself works. Give it its real props here.
const MaskedView = RNMaskedView as unknown as ComponentType<ViewProps & { maskElement: ReactElement }>;

/** Big headings with the green-grey gradient ("Snap Your Plate, Know Your Meal"). */
export function GradientText({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  const textStyle = [styles.gradientBase, style];
  return (
    <MaskedView maskElement={<Text style={textStyle}>{children}</Text>} accessible accessibilityRole="header">
      <LinearGradient colors={headingGradient} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }}>
        <Text style={[textStyle, { opacity: 0 }]}>{children}</Text>
      </LinearGradient>
    </MaskedView>
  );
}

/** PW/Header: centred "PlateWise", bell (with unread dot) and avatar. 62 px from the top on iPhone 17. */
export function AppHeader({ onBack }: { onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  const { unreadCount } = useData();
  return (
    <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) + 3 }]}>
      <View style={styles.headerSide}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
            <Icon name="arrowLeft" width={24} height={13.4} />
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.headerTitle} accessibilityRole="header">
        PlateWise
      </Text>
      <View style={[styles.headerSide, styles.headerRight]}>
        <Pressable
          onPress={() => router.push('/notifications')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        >
          <Icon name="bell" size={24} />
          {unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
        </Pressable>
        <Pressable onPress={() => router.push('/profile')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Your profile">
          <Avatar size={38} />
        </Pressable>
      </View>
    </View>
  );
}

/** Back circle + centred title, used by the pushed screens (Log In, Profile, Meal...). */
export function TopBar({
  title,
  onBack = () => (router.canGoBack() ? router.back() : router.replace('/')),
  right,
  light,
  style,
}: {
  title?: string;
  onBack?: (() => void) | null;
  right?: ReactNode;
  light?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 20) - 3 }, style]}>
      <View style={styles.topSide}>
        {onBack ? <CircleButton icon="arrowLeft" onPress={onBack} label="Back" /> : null}
      </View>
      {title ? (
        <Text style={[styles.topTitle, light && { color: colors.white }]} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      <View style={[styles.topSide, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

/** The cream panel with 60 px top corners that holds forms and results. */
export function CreamPanel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

/** Sage block with a white plate circle: shown where a meal has no saved photo (decision 5). */
export function PhotoPlaceholder({
  size = 120,
  showText = true,
  style,
}: {
  size?: number;
  showText?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.placeholder, style]} accessibilityLabel="Photo not saved">
      <View style={[styles.plate, { width: size, height: size, borderRadius: size / 2 }]}>
        <Icon name="tabScan" width={size * 0.4} height={size * 0.37} />
      </View>
      {showText ? <Text style={styles.placeholderText}>Photo not saved</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.sectionLabel, style]}>{children}</Text>;
}

export function EmptyCard({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  gradientBase: { fontFamily: fonts.regular, fontSize: 36, lineHeight: 40, color: colors.black },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 2,
    backgroundColor: colors.white,
  },
  headerSide: { width: 92, flexDirection: 'row', alignItems: 'center', paddingLeft: 6 },
  headerRight: { justifyContent: 'flex-end', gap: 16 },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 18, color: colors.black },
  unreadDot: {
    position: 'absolute',
    right: -2,
    top: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D9534F',
    borderWidth: 1,
    borderColor: colors.white,
  },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 },
  topSide: { width: 56 },
  topTitle: { flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 20, color: colors.black },
  panel: {
    backgroundColor: colors.creamPanel,
    borderTopLeftRadius: radius.panel,
    borderTopRightRadius: radius.panel,
    paddingHorizontal: 20,
    paddingTop: 34,
    ...shadow(4),
  },
  placeholder: { backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center', gap: 10 },
  plate: { backgroundColor: colors.whiteGlass, alignItems: 'center', justifyContent: 'center' },
  placeholderText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  sectionLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.label, marginTop: 6 },
  empty: { backgroundColor: colors.cream, borderRadius: radius.scanCard, padding: 24, alignItems: 'center', gap: 8 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.black, textAlign: 'center' },
  emptyBody: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, textAlign: 'center' },
});
