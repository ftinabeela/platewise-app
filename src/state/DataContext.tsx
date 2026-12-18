// The logged-in user's meals, notifications, settings and weight history.
//
// Storage: a local copy on the phone (AsyncStorage, one bucket per user) so the app is instant and
// works offline, plus a cloud copy of the meals in Firestore (src/lib/cloud.ts). New users start with
// an empty journal: there is no sample data any more. If Firestore cannot be reached (for example the
// security rules are not published yet) the app keeps working from the local copy and logs a warning.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useAuth } from '@/context/AuthContext';
import { deleteMealFromCloud, loadMealsFromCloud, saveMealToCloud, updateMealInCloud } from '@/src/lib/cloud';
import { formatEnergy, MEAL_TYPE_LABEL, mealTypeFor } from '@/src/lib/format';
import { newId } from '@/src/lib/meals';
import { syncReminders } from '@/src/lib/reminders';
import type { AppNotification, AppSettings, Meal, WeightEntry } from '@/src/types/app';

export const DEFAULT_SETTINGS: AppSettings = {
  reminders: true,
  reminderTimes: {
    breakfast: { time: '08:00', enabled: true },
    lunch: { time: '12:30', enabled: true },
    snack: { time: '16:00', enabled: false },
    dinner: { time: '19:30', enabled: true },
  },
  dailyTips: true,
  showBoxes: true,
  checkLowConfidence: true,
  savePhotos: true,
  weightUnit: 'kg',
  energyUnit: 'kcal',
  macroTargets: { carbs: 50, fat: 25, protein: 25 },
  avatarUri: null,
  customFoodPhoto: 'ask',
};

const DATA_VERSION = 2;

interface StoredData {
  version: number;
  meals: Meal[];
  notifications: AppNotification[];
  settings: AppSettings;
  weights: WeightEntry[];
}

interface DataValue {
  ready: boolean;
  /** Newest first. */
  meals: Meal[];
  notifications: AppNotification[];
  unreadCount: number;
  settings: AppSettings;
  weights: WeightEntry[];
  getMeal: (id: string) => Meal | undefined;
  addMeal: (meal: Meal) => void;
  updateMeal: (id: string, changes: Partial<Meal>) => void;
  deleteMeal: (id: string) => void;
  toggleFavourite: (id: string) => void;
  /** Copies a meal with today's date. Returns the new meal's id. */
  logAgain: (id: string) => string | null;
  markAllRead: () => void;
  markRead: (id: string) => void;
  updateSettings: (changes: Partial<AppSettings>) => void;
  logWeight: (kg: number) => void;
  clearAllData: () => void;
}

const DataContext = createContext<DataValue | null>(null);

const storageKey = (uid: string) => `pw:data:${uid}`;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const uid = user?.uid ?? null;
  // Data is tagged with its owner, so switching accounts never shows the previous user's meals.
  const [store, setStore] = useState<{ uid: string; data: StoredData } | null>(null);
  const data = store && store.uid === uid ? store.data : null;
  const loadingFor = useRef<string | null>(null);
  const mealsRef = useRef<Meal[]>([]);
  const currentWeight = profile?.currentWeight;

  const freshData = useCallback(
    (keepSettings?: AppSettings): StoredData => ({
      version: DATA_VERSION,
      meals: [],
      notifications: [],
      settings: keepSettings ?? DEFAULT_SETTINGS,
      // Real starting point: the weight the user typed in Profile Setup.
      weights: currentWeight ? [{ date: Date.now(), kg: currentWeight }] : [],
    }),
    [currentWeight],
  );

  useEffect(() => {
    mealsRef.current = data?.meals ?? [];
  }, [data]);

  // Load the bucket whenever the logged-in user changes.
  useEffect(() => {
    if (!uid) {
      loadingFor.current = null;
      return;
    }
    if (loadingFor.current === uid) return;
    loadingFor.current = uid;
    let cancelled = false;
    (async () => {
      let next: StoredData | null = null;
      try {
        const raw = await AsyncStorage.getItem(storageKey(uid));
        if (raw) {
          const parsed = JSON.parse(raw) as StoredData;
          next = { ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } };
          // One-time clean-up of the old demo data (version 1): remove sample meals and turn photo saving on.
          if (parsed.version < DATA_VERSION) {
            const sampleIds = new Set(parsed.meals.filter((m) => m.sampleImage).map((m) => m.id));
            next = {
              ...next,
              version: DATA_VERSION,
              meals: parsed.meals.filter((m) => !sampleIds.has(m.id)),
              notifications: parsed.notifications.filter((n) => !n.mealId || !sampleIds.has(n.mealId)),
              settings: { ...next.settings, savePhotos: true },
              weights: sampleIds.size > 0 ? freshData().weights : parsed.weights,
            };
          }
        }
      } catch (e) {
        console.warn('Could not read saved data:', e);
      }
      if (cancelled) return;
      setStore({ uid, data: next ?? freshData() });

      // Merge with the cloud copy. Local meals the cloud does not have yet are uploaded; cloud meals
      // missing on this phone (new phone, reinstall) are added.
      try {
        const cloud = await loadMealsFromCloud(uid);
        if (cancelled) return;
        const localMeals = (next ?? freshData()).meals;
        const cloudIds = new Set(cloud.map((m) => m.id));
        const localIds = new Set(localMeals.map((m) => m.id));
        for (const m of localMeals) {
          if (!cloudIds.has(m.id)) saveMealToCloud(m).catch((e) => console.warn('Could not upload meal:', e));
        }
        const missing = cloud.filter((m) => !localIds.has(m.id));
        if (missing.length > 0) {
          setStore((st) => (st && st.uid === uid ? { uid, data: { ...st.data, meals: [...st.data.meals, ...missing] } } : st));
        }
      } catch (e) {
        console.warn('Meals are kept on this phone only (Firestore not reachable or rules not published):', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uid, freshData]);

  // Save every change.
  useEffect(() => {
    if (!store) return;
    AsyncStorage.setItem(storageKey(store.uid), JSON.stringify(store.data)).catch((e) => console.warn('Could not save data:', e));
  }, [store]);

  const update = useCallback((fn: (d: StoredData) => StoredData) => {
    setStore((s) => (s ? { uid: s.uid, data: fn(s.data) } : s));
  }, []);

  const addMeal = useCallback(
    (meal: Meal) => {
      saveMealToCloud(meal).catch((e) => console.warn('Could not save the meal to Firestore (kept on this phone):', e));
      update((d) => {
        const unit = d.settings.energyUnit;
        const note: AppNotification = {
          id: newId('n'),
          type: 'meal',
          title: `${MEAL_TYPE_LABEL[meal.mealType]} saved`,
          body: `${meal.title} · ${formatEnergy(meal.totalCalories, unit)}. Tap to view your meal.`,
          mealId: meal.id,
          createdAt: Date.now(),
          read: false,
        };
        const notes = [note];
        const target = profile?.targetCalories;
        if (target) {
          const today = startOfToday();
          const before = d.meals.filter((m) => m.mealDate >= today).reduce((s, m) => s + m.totalCalories, 0);
          const after = before + (meal.mealDate >= today ? meal.totalCalories : 0);
          if (before < target && after >= target) {
            notes.push({
              id: newId('n'),
              type: 'meal',
              title: 'Daily target reached',
              body: `You ate ${formatEnergy(after, unit)} of your ${formatEnergy(target, unit)} target.`,
              createdAt: Date.now() + 1,
              read: false,
            });
          }
        }
        return { ...d, meals: [meal, ...d.meals], notifications: [...notes.reverse(), ...d.notifications] };
      });
    },
    [update, profile?.targetCalories],
  );

  const syncChange = useCallback((id: string, changes: Partial<Meal>) => {
    const current = mealsRef.current.find((m) => m.id === id);
    if (current) updateMealInCloud({ ...current, ...changes }).catch((e) => console.warn('Could not update the meal in Firestore:', e));
  }, []);

  const updateMeal = useCallback(
    (id: string, changes: Partial<Meal>) => {
      syncChange(id, changes);
      update((d) => ({ ...d, meals: d.meals.map((m) => (m.id === id ? { ...m, ...changes } : m)) }));
    },
    [update, syncChange],
  );

  const deleteMeal = useCallback(
    (id: string) => {
      if (uid) deleteMealFromCloud(uid, id).catch((e) => console.warn('Could not delete the meal in Firestore:', e));
      update((d) => ({
        ...d,
        meals: d.meals.filter((m) => m.id !== id),
        notifications: d.notifications.map((n) => (n.mealId === id ? { ...n, mealId: undefined } : n)),
      }));
    },
    [update, uid],
  );

  const toggleFavourite = useCallback(
    (id: string) => {
      const current = mealsRef.current.find((m) => m.id === id);
      if (current) syncChange(id, { isFavourite: !current.isFavourite });
      update((d) => ({ ...d, meals: d.meals.map((m) => (m.id === id ? { ...m, isFavourite: !m.isFavourite } : m)) }));
    },
    [update, syncChange],
  );

  const logAgain = useCallback(
    (id: string) => {
      const source = data?.meals.find((m) => m.id === id);
      if (!source) return null;
      const now = Date.now();
      const copy: Meal = { ...source, id: newId('meal'), mealDate: now, mealType: mealTypeFor(now), isFavourite: false };
      addMeal(copy);
      return copy.id;
    },
    [data?.meals, addMeal],
  );

  const markAllRead = useCallback(
    () => update((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) })),
    [update],
  );

  const markRead = useCallback(
    (id: string) =>
      update((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    [update],
  );

  const updateSettings = useCallback(
    (changes: Partial<AppSettings>) => {
      update((d) => {
        const settings = { ...d.settings, ...changes };
        if ('reminders' in changes || 'reminderTimes' in changes || 'dailyTips' in changes) {
          void syncReminders(settings);
        }
        return { ...d, settings };
      });
    },
    [update],
  );

  const logWeight = useCallback(
    (kg: number) => update((d) => ({ ...d, weights: [...d.weights, { date: Date.now(), kg }] })),
    [update],
  );

  const clearAllData = useCallback(() => {
    if (uid) {
      for (const m of mealsRef.current) {
        deleteMealFromCloud(uid, m.id).catch((e) => console.warn('Could not delete the meal in Firestore:', e));
      }
    }
    update((d) => ({ ...d, meals: [], notifications: [], weights: [] }));
  }, [uid, update]);

  const value = useMemo<DataValue>(() => {
    const meals = [...(data?.meals ?? [])].sort((a, b) => b.mealDate - a.mealDate);
    const notifications = [...(data?.notifications ?? [])].sort((a, b) => b.createdAt - a.createdAt);
    return {
      ready: data !== null,
      meals,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      settings: data?.settings ?? DEFAULT_SETTINGS,
      weights: [...(data?.weights ?? [])].sort((a, b) => a.date - b.date),
      getMeal: (id: string) => meals.find((m) => m.id === id),
      addMeal,
      updateMeal,
      deleteMeal,
      toggleFavourite,
      logAgain,
      markAllRead,
      markRead,
      updateSettings,
      logWeight,
      clearAllData,
    };
  }, [
    data,
    addMeal,
    updateMeal,
    deleteMeal,
    toggleFavourite,
    logAgain,
    markAllRead,
    markRead,
    updateSettings,
    logWeight,
    clearAllData,
  ]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
