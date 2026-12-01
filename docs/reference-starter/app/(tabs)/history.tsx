import { useFocusEffect } from 'expo-router';
import { collection, getDocs, query, where, type Timestamp } from 'firebase/firestore';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { db } from '@/src/lib/firebase';
import { useAuth } from '@/src/state/AuthContext';
import { colors, shadow } from '@/src/theme';

interface MealRow {
  id: string;
  date: Date | null;
  calories: number;
  isPartial: boolean;
  itemCount: number;
}

// Placeholder. Rebuild from the Figma designs (and add the weekly charts in roadmap step 8).
export default function History() {
  const { user } = useAuth();
  const [meals, setMeals] = useState<MealRow[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let active = true;
      (async () => {
        try {
          // Filtering by user only, then sorting here, avoids needing a Firestore composite index.
          const snap = await getDocs(query(collection(db, 'meals'), where('userID', '==', user.uid)));
          const rows: MealRow[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: (data.mealDate as Timestamp | null)?.toDate() ?? null,
              calories: data.totalCalories ?? 0,
              isPartial: !!data.isPartial,
              itemCount: data.itemCount ?? 0,
            };
          });
          rows.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
          if (active) setMeals(rows);
        } catch (e) {
          console.warn('Could not load meals', e);
          if (active) setMeals([]);
        }
      })();
      return () => {
        active = false;
      };
    }, [user]),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text style={styles.heading}>Meal history</Text>
      {meals === null ? (
        <ActivityIndicator style={{ marginTop: 32 }} color={colors.dark} />
      ) : meals.length === 0 ? (
        <Text style={styles.empty}>No meals saved yet.</Text>
      ) : (
        <FlatList
          data={meals}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          renderItem={({ item }) => (
            <View style={[styles.card, shadow(1)]}>
              <Text style={styles.date}>{item.date ? item.date.toLocaleString() : 'Just now'}</Text>
              <Text style={styles.cal}>
                {item.calories} kcal{item.isPartial ? ' (partial)' : ''}
              </Text>
              <Text style={styles.muted}>{item.itemCount} foods</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  heading: { fontSize: 24, fontWeight: '700', color: colors.dark, padding: 16 },
  empty: { color: colors.muted, paddingHorizontal: 16 },
  card: { backgroundColor: colors.bg, borderRadius: 16, padding: 14, gap: 2, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  date: { color: colors.muted, fontSize: 13 },
  cal: { fontSize: 20, fontWeight: '600', color: colors.dark },
  muted: { color: colors.muted, fontSize: 14 },
});
