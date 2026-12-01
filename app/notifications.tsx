// overlay/notifications (Figma 145:537): a panel dropping from the top, from the header bell.
// Groups Today / Yesterday / Earlier. Meal record → Meal Detail. "Notification settings" → Settings.

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CircleButton } from '@/components/ui/Controls';
import { Icon, type IconName } from '@/src/icons/Icon';
import { daysAgo, formatTime, relativeDay } from '@/src/lib/format';
import { useData } from '@/src/state/DataContext';
import type { AppNotification } from '@/src/types/app';
import { colors, fonts, radius } from '@/src/theme';

const ICON: Record<AppNotification['type'], { icon: IconName; bg: string }> = {
  meal: { icon: 'dropGold', bg: colors.sage },
  reminder: { icon: 'iconAlarm', bg: '#E9DCA8' },
  tip: { icon: 'iconSaladSm', bg: colors.lightSage },
};

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { notifications, markAllRead, markRead, getMeal } = useData();
  const [drop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(drop, { toValue: 1, useNativeDriver: true, bounciness: 0, speed: 14 }).start();
  }, [drop]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const groups: { title: string; items: AppNotification[] }[] = [
    { title: 'Today', items: notifications.filter((n) => daysAgo(n.createdAt) <= 0) },
    { title: 'Yesterday', items: notifications.filter((n) => daysAgo(n.createdAt) === 1) },
    { title: 'Earlier', items: notifications.filter((n) => daysAgo(n.createdAt) > 1) },
  ].filter((g) => g.items.length > 0);

  const open = (n: AppNotification) => {
    markRead(n.id);
    if (n.mealId && getMeal(n.mealId)) {
      router.back();
      router.push({ pathname: '/meal/[id]', params: { id: n.mealId } });
    }
  };

  const translateY = drop.interpolate({ inputRange: [0, 1], outputRange: [-height * 0.7, 0] });

  return (
    <View style={styles.fill}>
      <Pressable style={styles.dim} onPress={close} accessibilityRole="button" accessibilityLabel="Close notifications" />
      <Animated.View style={[styles.panel, { paddingTop: Math.max(insets.top, 20) + 10, maxHeight: height * 0.85, transform: [{ translateY }] }]}>
        <View style={styles.headRow}>
          <Text style={styles.title} accessibilityRole="header">
            Notifications
          </Text>
          <CircleButton icon="closeX" onPress={close} size={40} label="Close" />
        </View>
        <Pressable onPress={markAllRead} hitSlop={8} style={{ alignSelf: 'flex-start' }} accessibilityRole="button">
          <Text style={styles.link}>Mark all as read</Text>
        </Pressable>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingTop: 8 }}>
          {groups.length === 0 ? <Text style={styles.empty}>You are all caught up.</Text> : null}
          {groups.map((g) => (
            <View key={g.title} style={{ gap: 8 }}>
              <Text style={styles.group}>{g.title}</Text>
              {g.items.map((n) => (
                <Pressable
                  key={n.id}
                  onPress={() => open(n)}
                  style={({ pressed }) => [styles.item, pressed && { opacity: 0.8 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${n.read ? '' : 'Unread. '}${n.title}. ${n.body}`}
                >
                  <View style={[styles.iconBg, { backgroundColor: ICON[n.type].bg }]}>
                    <Icon name={ICON[n.type].icon} size={20} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.itemTop}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {n.title}
                      </Text>
                      <Text style={styles.time}>{daysAgo(n.createdAt) <= 0 ? formatTime(n.createdAt) : relativeDay(n.createdAt)}</Text>
                    </View>
                    <Text style={styles.body}>{n.body}</Text>
                  </View>
                  {!n.read ? <View style={styles.unread} /> : null}
                </Pressable>
              ))}
            </View>
          ))}
        </ScrollView>
        <Pressable
          onPress={() => {
            router.back();
            router.navigate('/settings');
          }}
          hitSlop={8}
          style={styles.settingsLink}
          accessibilityRole="link"
        >
          <Text style={styles.link}>Notification settings</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: colors.dim },
  panel: {
    backgroundColor: colors.white,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    paddingHorizontal: 16,
    paddingBottom: 18,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
  link: { fontFamily: fonts.semibold, fontSize: 12, color: colors.green },
  group: { fontFamily: fonts.semibold, fontSize: 13, color: colors.label, marginTop: 4 },
  item: { flexDirection: 'row', gap: 12, backgroundColor: colors.cream, borderRadius: radius.card, paddingHorizontal: 14, paddingVertical: 12 },
  iconBg: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  itemTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.black },
  time: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  body: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, paddingRight: 8 },
  unread: { position: 'absolute', right: 6, top: 30, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red },
  empty: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, textAlign: 'center', paddingVertical: 20 },
  settingsLink: { alignSelf: 'center', marginTop: 12 },
});
