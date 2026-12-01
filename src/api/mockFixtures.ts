// Mock results matching API contract v0.2, section 6.
// All nutrient values are PLACEHOLDERS, not final SG FoodID values.

import type { MockScenario } from '@/src/config';
import type { AnalyzeResponse } from '@/src/types/api';
import type { FoodRecord } from '@/src/types/app';

const rice = {
  item_id: 'i1',
  food_key: 'white_rice',
  display_name: 'Plain white rice',
  confidence: 0.91,
  bbox: { x: 0.12, y: 0.3, w: 0.35, h: 0.28 },
  portion: {
    method: 'ps_ref_band' as const,
    grams: 200,
    count: null,
    label: 'About 200 g',
    is_estimate: true,
    source: 'SG Food Atlas FA0193',
  },
  nutrition: { calories: 260.0, protein_g: 5.4, carbs_g: 56.0, fat_g: 0.6, fibre_g: 0.8 },
  nutrition_ref: 'foods/white_rice',
};

const eggs = {
  item_id: 'i2',
  food_key: 'boiled_egg',
  display_name: 'Boiled egg',
  confidence: 0.84,
  bbox: { x: 0.55, y: 0.34, w: 0.18, h: 0.15 },
  portion: {
    method: 'count' as const,
    grams: 108,
    count: 2,
    label: '2 eggs, about 108 g',
    is_estimate: true,
    source: 'SG Food Atlas FA0069 (54 g each)',
  },
  nutrition: { calories: 167.4, protein_g: 13.6, carbs_g: 1.2, fat_g: 11.4, fibre_g: 0.0 },
  nutrition_ref: 'foods/boiled_egg',
};

const chickenNoPortion = {
  item_id: 'i3',
  food_key: 'fried_chicken',
  display_name: 'Fried chicken',
  confidence: 0.46, // below 0.50, so it shows the "Check this" badge
  bbox: { x: 0.2, y: 0.62, w: 0.3, h: 0.22 },
  portion: {
    method: 'unavailable' as const,
    grams: null,
    count: null,
    label: 'Portion not available',
    is_estimate: true,
    source: '',
  },
  nutrition: null,
  nutrition_ref: 'foods/fried_chicken',
};

const RICE_AND_EGG: AnalyzeResponse = {
  request_id: 'mock-rice-and-egg',
  model_version: 'mock-0.1',
  image: { width: 960, height: 1280 },
  items: [rice, eggs],
  totals: {
    calories: 427.4,
    protein_g: 19.0,
    carbs_g: 57.2,
    fat_g: 12.0,
    fibre_g: 0.8,
    is_partial: false,
    items_counted: 2,
    items_total: 2,
  },
  warnings: [],
};

const PARTIAL: AnalyzeResponse = {
  request_id: 'mock-partial',
  model_version: 'mock-0.1',
  image: { width: 960, height: 1280 },
  items: [rice, chickenNoPortion],
  totals: {
    calories: 260.0,
    protein_g: 5.4,
    carbs_g: 56.0,
    fat_g: 0.6,
    fibre_g: 0.8,
    is_partial: true,
    items_counted: 1,
    items_total: 2,
  },
  warnings: ['portion_unavailable_for_some_items', 'partial_total', 'low_confidence_items'],
};

const EMPTY: AnalyzeResponse = {
  request_id: 'mock-empty',
  model_version: 'mock-0.1',
  image: { width: 960, height: 1280 },
  items: [],
  totals: {
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    fibre_g: 0,
    is_partial: false,
    items_counted: 0,
    items_total: 0,
  },
  warnings: ['no_food_detected'],
};

export function getMockResponse(scenario: MockScenario): AnalyzeResponse {
  const map = { rice_and_egg: RICE_AND_EGG, partial: PARTIAL, empty: EMPTY };
  // Return a copy so screens can never mutate the shared fixture.
  return JSON.parse(JSON.stringify(map[scenario] ?? RICE_AND_EGG)) as AnalyzeResponse;
}

/** Used by "Add missing food" when the Firestore "foods" collection is empty and mock mode is on. */
export const MOCK_FOODS: FoodRecord[] = [
  {
    foodKey: 'white_rice',
    displayName: 'Plain white rice',
    caloriesPer100g: 130,
    proteinPer100g: 2.7,
    carbsPer100g: 28,
    fatPer100g: 0.3,
    fibrePer100g: 0.4,
    standardServingG: 200,
  },
  {
    foodKey: 'boiled_egg',
    displayName: 'Boiled egg',
    caloriesPer100g: 155,
    proteinPer100g: 12.6,
    carbsPer100g: 1.1,
    fatPer100g: 10.6,
    fibrePer100g: 0,
    standardServingG: 54,
  },
  {
    foodKey: 'fried_chicken',
    displayName: 'Fried chicken',
    caloriesPer100g: 250,
    proteinPer100g: 20,
    carbsPer100g: 8,
    fatPer100g: 15,
    fibrePer100g: 0.3,
    standardServingG: 100,
  },
];
