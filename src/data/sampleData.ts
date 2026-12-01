// SAMPLE DATA so every screen has something to show before real meals are saved.
// It follows the prototype's story (docs/figma-map.md, "Sample data used in the designs"):
// Nasi Lemak 389 kcal, Rice & Egg 344, Nasi Campur 520, Nasi Kerabu 610, Plain Rice 260.
// It is written to this phone only (never to Firestore) and can be reset in Settings.

import { findFood } from '@/src/data/foods';
import { mealTypeFor } from '@/src/lib/format';
import { buildMeal, newId } from '@/src/lib/meals';
import { nutritionForGrams, recomputeTotals } from '@/src/lib/nutrition';
import type { PortionMethod } from '@/src/types/api';
import type { AppNotification, Meal, SampleImageKey, ScanItem, WeightEntry } from '@/src/types/app';

type Part = {
  key: string;
  name?: string;
  grams: number | null;
  label: string;
  method?: PortionMethod;
  confidence?: number;
};

function item(p: Part, i: number): ScanItem {
  const food = findFood(p.key);
  const counted = p.grams != null && food != null;
  return {
    item_id: `i${i + 1}`,
    source: 'detected',
    food_key: p.key,
    display_name: p.name ?? food?.displayName ?? p.key,
    confidence: p.confidence ?? 0.85,
    bbox: null,
    portion: {
      method: counted ? (p.method ?? 'standard_serving') : 'unavailable',
      grams: p.grams,
      count: null,
      label: p.label,
      is_estimate: true,
      source: counted ? 'Placeholder' : '',
    },
    nutrition: counted ? nutritionForGrams(food!, p.grams!) : null,
    nutrition_ref: `foods/${p.key}`,
  };
}

function at(daysBack: number, hour: number, minute: number): number {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
}

function meal(
  uid: string,
  title: string,
  when: number,
  parts: Part[],
  extra: { image?: SampleImageKey; favourite?: boolean } = {},
): Meal {
  const items = parts.map(item);
  const m = buildMeal({
    id: newId('meal'),
    uid,
    items,
    totals: recomputeTotals(items),
    mealDate: when,
    mealType: mealTypeFor(when),
    title,
  });
  return { ...m, sampleImage: extra.image, isFavourite: extra.favourite ?? false };
}

const RICE: Part = { key: 'white_rice', name: 'Rice', grams: 200, label: 'About 200 g', method: 'ps_ref_band', confidence: 0.91 };
const EGG: Part = { key: 'boiled_egg', name: 'Egg', grams: 54, label: '1 egg, about 54 g', method: 'count', confidence: 0.84 };

export function sampleMeals(uid: string): Meal[] {
  return [
    meal(uid, 'Nasi Kerabu', at(0, 13, 15), [
      { key: 'nasi_kerabu_rice', name: 'Blue Rice', grams: 200, label: 'About 200 g', method: 'ps_ref_band' },
      { key: 'ayam_percik', grams: 120, label: 'Standard serving, 120 g' },
      { key: 'ulam_kerisik', grams: 50, label: 'Standard serving, 50 g' },
    ], { image: 'nasi_kerabu', favourite: true }),
    meal(uid, 'Nasi Lemak', at(0, 8, 10), [
      RICE,
      EGG,
      { key: 'fried_anchovies', name: 'Anchovies', grams: 15, label: 'Standard serving, 15 g', confidence: 0.77 },
      { key: 'roasted_peanuts', grams: null, label: 'Portion not available', confidence: 0.46 },
    ], { image: 'nasi_lemak', favourite: true }),
    meal(uid, 'Nasi Campur', at(1, 19, 40), [
      { ...RICE, grams: 150, label: 'About 150 g' },
      { key: 'fried_chicken', grams: 100, label: 'Standard serving, 100 g' },
      { key: 'stir_fried_vegetables', grams: 100, label: 'Standard serving, 100 g' },
    ], { image: 'nasi_campur', favourite: true }),
    meal(uid, 'Rice & Egg', at(1, 12, 30), [RICE, EGG], { image: 'rice_egg', favourite: true }),
    meal(uid, 'Plain Rice', at(2, 13, 0), [RICE], { image: 'plain_rice' }),
    meal(uid, 'Lunch', at(3, 12, 45), [
      { key: 'fried_noodles', grams: 200, label: 'Standard serving, 200 g' },
      { key: 'fried_egg', grams: 60, label: '1 egg, about 60 g', method: 'count' },
      { key: 'teh_tarik', grams: 250, label: 'Standard serving, 250 ml' },
    ]),
    meal(uid, 'Roti Canai', at(4, 8, 30), [
      { key: 'roti_canai', grams: 95, label: '1 piece, about 95 g', method: 'count' },
      { key: 'curry_chicken', grams: 150, label: 'Standard serving, 150 g' },
    ]),
    meal(uid, 'Chicken Satay', at(5, 20, 0), [
      { key: 'chicken_satay', grams: 100, label: '5 sticks, about 100 g', method: 'count' },
      { key: 'cucumber_slices', grams: 40, label: 'Standard serving, 40 g' },
    ]),
  ];
}

export function sampleNotifications(meals: Meal[]): AppNotification[] {
  const lemak = meals.find((m) => m.title === 'Nasi Lemak');
  return [
    {
      id: newId('n'),
      type: 'meal',
      title: 'Breakfast saved',
      body: `Nasi Lemak · ${Math.round(lemak?.totalCalories ?? 389)} kcal. Tap to view your meal.`,
      mealId: lemak?.id,
      createdAt: at(0, 8, 12),
      read: false,
    },
    {
      id: newId('n'),
      type: 'reminder',
      title: 'Time to log breakfast',
      body: 'You usually eat around 8:00 AM. Snap your plate when you are ready.',
      createdAt: at(0, 7, 0),
      read: false,
    },
    {
      id: newId('n'),
      type: 'tip',
      title: 'Tip of the day',
      body: "Rice gave you 45% of today's calories. Try a smaller scoop or add more vegetables.",
      createdAt: at(0, 6, 0),
      read: true,
    },
    {
      id: newId('n'),
      type: 'meal',
      title: 'Daily target reached',
      body: 'You ate 1,850 of your 1,938 kcal target.',
      createdAt: at(1, 21, 0),
      read: true,
    },
    {
      id: newId('n'),
      type: 'reminder',
      title: 'Weekly weigh-in',
      body: 'Update your current weight to keep your target accurate.',
      createdAt: at(1, 9, 0),
      read: true,
    },
  ];
}

export function sampleWeights(currentKg: number): WeightEntry[] {
  return [
    { date: at(21, 9, 0), kg: currentKg - 1.5 },
    { date: at(10, 9, 0), kg: currentKg - 0.5 },
    { date: at(3, 9, 0), kg: currentKg + 0.5 },
  ];
}
