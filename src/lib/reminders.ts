// Local meal reminders and the daily tip (Settings > Reminders), using expo-notifications.
// Nothing here talks to a server; the phone schedules the notifications itself.

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { AppSettings, ReminderKey } from '@/src/types/app';

const LABEL: Record<ReminderKey, string> = {
  breakfast: 'breakfast',
  lunch: 'lunch',
  snack: 'your snack',
  dinner: 'dinner',
};

const TIPS = [
  'Rice is often the biggest part of a plate. A smaller scoop is an easy win.',
  'Add a side of vegetables or ulam to fill up with fewer calories.',
  'Sambal and fried sides add up quickly. Count them when you scan.',
  'Drink plain water instead of sweet drinks with your meal.',
];

let handlerSet = false;

function ensureHandler() {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Asks for permission once. Returns false if the user said no. */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    ensureHandler();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminders', { name: 'Meal reminders', importance: 3 /* DEFAULT */ });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch (e) {
    console.warn('Notifications are not available here:', e);
    return false;
  }
}

/** Replaces every scheduled reminder with the ones the settings ask for. */
export async function syncReminders(settings: AppSettings): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const wantsAny = settings.reminders || settings.dailyTips;
    if (!wantsAny) return;
    if (!(await ensureNotificationPermission())) return;

    if (settings.reminders) {
      for (const key of Object.keys(settings.reminderTimes) as ReminderKey[]) {
        const r = settings.reminderTimes[key];
        if (!r.enabled) continue;
        const [hour, minute] = r.time.split(':').map(Number);
        await Notifications.scheduleNotificationAsync({
          content: { title: `Time to log ${LABEL[key]}`, body: 'Snap your plate when you are ready.' },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'reminders' },
        });
      }
    }

    if (settings.dailyTips) {
      const tip = TIPS[new Date().getDate() % TIPS.length];
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Tip of the day', body: tip },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 9, minute: 0, channelId: 'reminders' },
      });
    }
  } catch (e) {
    console.warn('Could not schedule reminders:', e);
  }
}

export const tipOfTheDay = () => TIPS[new Date().getDate() % TIPS.length];
