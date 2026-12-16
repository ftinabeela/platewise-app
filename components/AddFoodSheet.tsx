// modal/add-food (Figma 131:285). Search the foods list by name; + adds a manual item and closes.
// A food with a standard serving is counted at that weight; one without is added as "unavailable".
// Foods come from Firestore "foods" when it has data, otherwise from the placeholder list.

import { collection, getDocs } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { GoldCircle } from '@/components/ui/Controls';
import { SectionLabel } from '@/components/ui/Layout';
import { db } from '@/firebaseConfig';
import { COMMON_FOOD_KEYS, FOODS } from '@/src/data/foods';
import { Icon } from '@/src/icons/Icon';
import { formatEnergy, type EnergyUnit } from '@/src/lib/format';
import { canEstimateManually } from '@/src/lib/nutrition';
import type { FoodRecord } from '@/src/types/app';
import { colors, fonts, radius } from '@/src/theme';

let cachedFoods: FoodRecord[] | null = null;

async function loadFoods(): Promise<FoodRecord[]> {
  if (cachedFoods) return cachedFoods;
  try {
    const snap = await Promise.race([
      getDocs(collection(db, 'foods')),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000)),
    ]);
    const list = snap.docs.map((d) => ({ foodKey: d.id, ...(d.data() as Omit<FoodRecord, 'foodKey'>) }));
    if (list.length > 0) {
      cachedFoods = list;
      return list;
    }
  } catch (e) {
    console.warn('Using placeholder foods (Firestore "foods" not reachable):', e);
  }
  cachedFoods = FOODS;
  return FOODS;
}

type Props = {
  visible: boolean;
  onClose: () => void;
  onAdd: (food: FoodRecord) => void;
  energyUnit: EnergyUnit;
};

/** Mounted only while open, so the search starts empty every time. */
export function AddFoodSheet(props: Props) {
  return props.visible ? <AddFoodInner {...props} /> : null;
}

function AddFoodInner({ visible, onClose, onAdd, energyUnit }: Props) {
  const [query, setQuery] = useState('');
  const [foods, setFoods] = useState<FoodRecord[]>(cachedFoods ?? FOODS);

  useEffect(() => {
    let live = true;
    void loadFoods().then((f) => {
      if (live) setFoods(f);
    });
    return () => {
      live = false;
    };
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return foods.filter((f) => f.displayName.toLowerCase().includes(q) || f.foodKey.includes(q.replace(/\s+/g, '_'))).slice(0, 20);
  }, [foods, query]);

  const common = foods.filter((f) => COMMON_FOOD_KEYS.includes(f.foodKey));

  const row = (f: FoodRecord) => (
    <View key={f.foodKey} style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{f.displayName}</Text>
        <Text style={styles.meta}>
          {formatEnergy(f.caloriesPer100g, energyUnit)} per 100 g ·{' '}
          {canEstimateManually(f) ? `serving ${f.standardServingG} g` : 'no standard serving, not counted'}
        </Text>
      </View>
      <GoldCircle
        size={38}
        label={`Add ${f.displayName}`}
        onPress={() => {
          onAdd(f);
          onClose();
        }}
      >
        <Text style={styles.plus}>+</Text>
      </GoldCircle>
    </View>
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Add a Food"
      subtitle="Pick the food PlateWise missed. Foods with a standard serving are counted at that weight; others are listed but not counted."
      maxHeight={0.9}
      headerRight={
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
          <Text style={styles.close}>Close</Text>
        </Pressable>
      }
    >
      <View style={styles.search}>
        <Icon name="search" size={24} />
        <TextInput
          style={styles.input}
          placeholder="Search foods, e.g. sambal"
          placeholderTextColor={colors.placeholder}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search foods"
        />
      </View>
      {query.trim() ? (
        <>
          <SectionLabel style={styles.section}>Results</SectionLabel>
          {results.length ? results.map(row) : <Text style={styles.meta}>No food matches “{query.trim()}”. Try another name.</Text>}
        </>
      ) : null}
      <SectionLabel style={styles.section}>Common foods</SectionLabel>
      {common.map(row)}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  close: { fontFamily: fonts.semibold, fontSize: 13, color: colors.green },
  search: { height: 54, borderRadius: radius.card, backgroundColor: colors.sage, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.black, height: '100%' },
  section: { marginTop: 18, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.cream, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 10 },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  meta: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, marginTop: 2 },
  plus: { fontFamily: fonts.bold, fontSize: 20, color: colors.black, marginTop: -2 },
});
