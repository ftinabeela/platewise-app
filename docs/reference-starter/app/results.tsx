import { Redirect, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LOW_CONFIDENCE } from '@/src/config';
import { fetchFoods } from '@/src/lib/foods';
import { bboxToStyle, containRect } from '@/src/lib/layout';
import { fromDetected, manualItem, recomputeTotals } from '@/src/lib/nutrition';
import { saveMeal } from '@/src/lib/saveMeal';
import { useAuth } from '@/src/state/AuthContext';
import { useScan } from '@/src/state/ScanContext';
import { colors, shadow } from '@/src/theme';
import type { FoodRecord, ScanItem } from '@/src/types/app';

export default function Results() {
  const router = useRouter();
  const { user } = useAuth();
  const { scan, clearScan } = useScan();

  const [items, setItems] = useState<ScanItem[]>(() => (scan ? fromDetected(scan.response.items) : []));
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [foods, setFoods] = useState<FoodRecord[] | null>(null);
  const [saving, setSaving] = useState(false);

  const totals = useMemo(() => recomputeTotals(items), [items]);

  // Nothing to show (for example the app was reopened on this screen): go home.
  if (!scan) return <Redirect href="/" />;

  const photoRect = containRect(scan.imageWidth || scan.response.image.width, scan.imageHeight || scan.response.image.height, box.w, box.h);

  async function openPicker() {
    setPickerOpen(true);
    if (foods === null) setFoods(await fetchFoods());
  }

  function addFood(food: FoodRecord) {
    setItems((prev) => [...prev, manualItem(food, `m${Date.now()}`)]);
    setPickerOpen(false);
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.item_id !== id));
  }

  function retake() {
    clearScan();
    router.replace('/scan');
  }

  async function onSave() {
    if (!user || !scan || items.length === 0) return;
    setSaving(true);
    try {
      await saveMeal({ uid: user.uid, imageUri: scan.imageUri, items, totals });
      clearScan();
      router.replace('/');
    } catch (e) {
      console.warn('saveMeal failed', e);
      Alert.alert('Could not save', 'Check your connection and try again.');
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Your meal</Text>

        {/* Photo with detection boxes */}
        <View style={styles.imageBox} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          <Image source={{ uri: scan.imageUri }} style={[StyleSheet.absoluteFill, { resizeMode: 'contain' }]} />
          {box.w > 0 &&
            items.map(
              (it) =>
                it.bbox && (
                  <View key={it.item_id} style={[styles.bbox, bboxToStyle(it.bbox, photoRect)]}>
                    <Text style={styles.bboxLabel} numberOfLines={1}>
                      {it.display_name}
                    </Text>
                  </View>
                ),
            )}
        </View>

        {items.length === 0 && (
          <View style={[styles.card, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={styles.itemName}>No food found</Text>
            <Text style={styles.muted}>Try retaking the photo, or add the food yourself below.</Text>
          </View>
        )}

        {/* Items */}
        {items.map((it) => (
          <View key={it.item_id} style={[styles.card, shadow(1)]}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemName}>{it.display_name}</Text>
              <Pressable onPress={() => removeItem(it.item_id)} hitSlop={12}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>

            {it.confidence !== null && it.confidence < LOW_CONFIDENCE && (
              <Text style={styles.badge}>Check this</Text>
            )}

            <Text style={styles.muted}>
              {it.portion.label}
              {it.portion.method === 'standard_serving' ? ' · based on a standard serving' : ''}
              {it.portion.method !== 'unavailable' && it.portion.is_estimate ? ' · estimated' : ''}
            </Text>

            {it.nutrition ? (
              <Text style={styles.nutrition}>
                {it.nutrition.calories} kcal · P {it.nutrition.protein_g} g · C {it.nutrition.carbs_g} g · F {it.nutrition.fat_g} g
              </Text>
            ) : (
              <Text style={styles.warn}>Portion not available for this food, so it is not counted in the total.</Text>
            )}
          </View>
        ))}

        {/* Totals */}
        <View style={[styles.card, { backgroundColor: colors.surface }, shadow(1)]}>
          <Text style={styles.muted}>{totals.is_partial ? 'Partial total' : 'Meal total'}</Text>
          <Text style={styles.total}>{totals.calories} kcal</Text>
          <Text style={styles.nutrition}>
            Protein {totals.protein_g} g · Carbs {totals.carbs_g} g · Fat {totals.fat_g} g · Fibre {totals.fibre_g} g
          </Text>
          {totals.is_partial && (
            <Text style={styles.muted}>
              {totals.items_counted} of {totals.items_total} foods counted
            </Text>
          )}
        </View>

        <Pressable style={styles.secondary} onPress={openPicker}>
          <Text style={styles.secondaryText}>Add missing food</Text>
        </Pressable>
        <Pressable
          style={[styles.primary, (saving || items.length === 0) && { opacity: 0.5 }]}
          onPress={onSave}
          disabled={saving || items.length === 0}
        >
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Save meal</Text>}
        </Pressable>
        <Pressable onPress={retake} disabled={saving}>
          <Text style={styles.link}>Retake photo</Text>
        </Pressable>
      </ScrollView>

      {/* Add missing food */}
      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.modalHeader}>
            <Text style={styles.heading}>Add a food</Text>
            <Pressable onPress={() => setPickerOpen(false)} hitSlop={12}>
              <Text style={styles.link}>Close</Text>
            </Pressable>
          </View>
          {foods === null ? (
            <ActivityIndicator style={{ marginTop: 32 }} color={colors.dark} />
          ) : foods.length === 0 ? (
            <Text style={[styles.muted, { padding: 20 }]}>
              No foods are available yet. The nutrition collection has not been filled in.
            </Text>
          ) : (
            <FlatList
              data={foods}
              keyExtractor={(f) => f.foodKey}
              contentContainerStyle={{ padding: 16, gap: 10 }}
              renderItem={({ item }) => (
                <Pressable style={[styles.card, shadow(1)]} onPress={() => addFood(item)}>
                  <Text style={styles.itemName}>{item.displayName}</Text>
                  <Text style={styles.muted}>{item.caloriesPer100g} kcal per 100 g</Text>
                </Pressable>
              )}
            />
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12 },
  heading: { fontSize: 24, fontWeight: '700', color: colors.dark },
  imageBox: { height: 320, borderRadius: 16, backgroundColor: '#111', overflow: 'hidden' },
  bbox: { position: 'absolute', borderWidth: 2, borderColor: colors.accent, borderRadius: 6 },
  bboxLabel: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    color: '#000',
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 4,
    maxWidth: '100%',
  },
  card: { backgroundColor: colors.bg, borderRadius: 16, padding: 14, gap: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemName: { fontSize: 17, fontWeight: '600', color: colors.text },
  remove: { color: colors.danger, fontSize: 14 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    color: colors.dark,
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  muted: { color: colors.muted, fontSize: 14 },
  nutrition: { color: colors.text, fontSize: 14 },
  warn: { color: colors.danger, fontSize: 14 },
  total: { fontSize: 30, fontWeight: '700', color: colors.dark },
  primary: { backgroundColor: colors.dark, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondary: { backgroundColor: colors.surface, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  secondaryText: { color: colors.dark, fontSize: 16, fontWeight: '600' },
  link: { color: colors.dark, textAlign: 'center', paddingVertical: 6 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
});
