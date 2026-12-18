// modal/add-food (Figma 131:285, no-match state "modal/add-food · custom"). Search the foods list by
// name; + adds a manual item and closes. A food with a standard serving is counted at that weight;
// one without is added as "unavailable". Foods come from Firestore "foods" when it has data,
// otherwise from the placeholder list.
//
// When nothing matches, the user can add the text as a CUSTOM food: one food component (not a whole
// meal), no calories, no portion. The first time (and only if photos are saved) a short note explains
// that the meal photo may be linked to it (Figma "sheet/custom-food-photo-note").

import { collection, getDocs } from 'firebase/firestore';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { GoldCircle } from '@/components/ui/Controls';
import { SectionLabel } from '@/components/ui/Layout';
import { db } from '@/firebaseConfig';
import { COMMON_FOOD_KEYS, FOODS } from '@/src/data/foods';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/src/icons/Icon';
import { similarFoods, validateCustomName } from '@/src/lib/customFood';
import { formatEnergy, type EnergyUnit } from '@/src/lib/format';
import { canEstimateManually } from '@/src/lib/nutrition';
import type { AppSettings, FoodRecord } from '@/src/types/app';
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
  /** A food that is not in our list (name already checked). */
  onAddCustom: (name: string) => void;
  /** Show the one-time photo note before the first custom food (photos are saved and it was not answered yet). */
  askPhotoNote: boolean;
  onPhotoChoice: (choice: Exclude<AppSettings['customFoodPhoto'], 'ask'>) => void;
  energyUnit: EnergyUnit;
};

/** Mounted only while open, so the search starts empty every time. */
export function AddFoodSheet(props: Props) {
  return props.visible ? <AddFoodInner {...props} /> : null;
}

function AddFoodInner({ visible, onClose, onAdd, onAddCustom, askPhotoNote, onPhotoChoice, energyUnit }: Props) {
  const [query, setQuery] = useState('');
  // A custom food waiting for the answer to the one-time photo note.
  const [pending, setPending] = useState<string | null>(null);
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

  // In the order of COMMON_FOOD_KEYS; keys the food list does not have are skipped.
  const common = COMMON_FOOD_KEYS.map((k) => foods.find((f) => f.foodKey === k)).filter((f): f is FoodRecord => f != null);

  const trimmed = query.trim();
  const noMatch = trimmed.length > 0 && results.length === 0;
  // A typed name that is already in the list ("popcorn") is not offered as custom.
  const exact = results.some((f) => f.displayName.toLowerCase() === trimmed.toLowerCase());
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const similar = useMemo(() => (noMatch ? similarFoods(foods, trimmed) : []), [noMatch, foods, trimmed]);
  // The custom row is available as soon as the sheet opens; once the user types it offers that text,
  // below any matching foods ("corn" shows Popcorn and Add “corn” as a custom food).
  const check = trimmed ? validateCustomName(trimmed) : null;

  const addCustom = (name: string) => {
    onAddCustom(name);
    onClose();
  };
  const tapCustom = () => {
    if (!check || !check.ok) return;
    if (askPhotoNote) setPending(check.name);
    else addCustom(check.name);
  };
  const answerNote = (choice: 'share' | 'name_only') => {
    if (!pending) return;
    onPhotoChoice(choice);
    addCustom(pending);
  };

  const customRowEl = (title: string, sub: string, onPress: () => void, label: string) => (
    <View style={[styles.row, styles.customRow]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{title}</Text>
        <Text style={styles.meta}>{sub}</Text>
      </View>
      <GoldCircle size={38} label={label} onPress={onPress}>
        <Text style={styles.plus}>+</Text>
      </GoldCircle>
    </View>
  );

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

  if (pending) {
    return (
      <BottomSheet
        visible={visible}
        onClose={() => setPending(null)}
        title="Help us recognise your food"
        maxHeight={0.9}
        footer={
          <View style={{ gap: 10 }}>
            <Button label="OK, got it" onPress={() => answerNote('share')} />
            <Button label="Name only, no photo" variant="secondary" onPress={() => answerNote('name_only')} />
          </View>
        }
      >
        <Text style={styles.noteBody}>
          We use your meal photo and the food name you typed to improve how PlateWise recognises food. Only the PlateWise team can see them.
        </Text>
        <Text style={styles.noteBody}>We’ll update PlateWise with foods people add. Calories will show once the food is available.</Text>
        <Text style={styles.noteStrong}>Custom foods are single food components, not a whole meal. Add one food at a time.</Text>
        <Text style={styles.noteSmall}>You can change this any time in Settings → Data & privacy.</Text>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Add a Food"
      subtitle={
        noMatch
          ? 'Can’t find the food? Add it as a custom food. It joins your meal without calories for now.'
          : 'Pick the food PlateWise missed. Foods with a standard serving are counted at that weight; others are listed but not counted.'
      }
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
          ref={inputRef}
          style={styles.input}
          placeholder="Search a food, or type a new one"
          placeholderTextColor={colors.placeholder}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search foods"
        />
      </View>
      {!trimmed ? (
        <View style={{ marginTop: 18 }}>
          {customRowEl('Add a custom food', 'Not in our list? Type its name above', () => inputRef.current?.focus(), 'Add a custom food')}
        </View>
      ) : (
        <>
          <SectionLabel style={styles.section}>Results</SectionLabel>
          {results.length ? (
            results.map(row)
          ) : similar.length ? (
            <>
              <Text style={styles.didYouMean}>Did you mean</Text>
              {similar.map(row)}
            </>
          ) : (
            <Text style={styles.meta}>No match in our food list.</Text>
          )}
          {check && check.ok && !exact ? (
            <>
              <View style={{ marginTop: 8 }}>
                {customRowEl(`Add “${check.name}” as a custom food`, 'Not in our list yet · no calories for now', tapCustom, `Add ${check.name} as a custom food`)}
              </View>
              <Text style={styles.smallNote}>We’ll add this food to PlateWise based on your input. Calories will show once it’s available.</Text>
            </>
          ) : null}
          {noMatch || (check && !check.ok) ? (
            <View style={styles.notice}>
              <Text style={styles.noticeTitle}>Add one food at a time</Text>
              <Text style={check && !check.ok ? styles.noticeError : styles.noticeBody}>
                {check && !check.ok
                  ? check.message
                  : 'Custom foods are single components, such as a side, topping or sauce. A whole meal or a set (for example “nasi kerabu set”) can’t be added. Add its parts instead.'}
              </Text>
            </View>
          ) : null}
        </>
      )}
      {/* The common list is hidden while typing, so the results and the custom row stay in view. */}
      {!trimmed ? (
        <>
          <View style={styles.commonHead}>
            <SectionLabel style={styles.sectionInline}>Common foods</SectionLabel>
            <Text style={styles.commonCount}>{common.length} foods · scroll</Text>
          </View>
          {common.map(row)}
        </>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  close: { fontFamily: fonts.semibold, fontSize: 13, color: colors.green },
  search: { height: 54, borderRadius: radius.card, backgroundColor: colors.sage, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.black, height: '100%' },
  section: { marginTop: 18, marginBottom: 10 },
  sectionInline: { marginTop: 0, marginBottom: 0 },
  commonHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 10 },
  commonCount: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.cream, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 10 },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  meta: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, marginTop: 2 },
  plus: { fontFamily: fonts.bold, fontSize: 20, color: colors.black, marginTop: -2 },
  customRow: { backgroundColor: colors.oliveTint },
  didYouMean: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted, marginBottom: 8 },
  smallNote: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, marginTop: 2, marginBottom: 12 },
  notice: { backgroundColor: 'rgba(191, 216, 189, 0.45)', borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 14, gap: 6 },
  noticeTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.black },
  noticeBody: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, lineHeight: 17 },
  noticeError: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger, lineHeight: 17 },
  noteBody: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: 12 },
  noteStrong: { fontFamily: fonts.semibold, fontSize: 14, color: colors.black, lineHeight: 20, marginBottom: 12 },
  noteSmall: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginBottom: 8 },
});
