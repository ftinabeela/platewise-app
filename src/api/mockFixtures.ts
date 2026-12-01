// Mock results matching API contract v0.2, section 6.
// All nutrient values are PLACEHOLDERS, not final SG FoodID values.

import type { MockScenario } from '@/src/config';
import type { AnalyzeResponse } from '@/src/types/api';
import { FOODS } from '@/src/data/foods';
import type { FoodRecord } from '@/src/types/app';

const rice = {
  item_id: 'i1',
  food_key: 'white_rice',
  display_name: 'Rice',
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


// Matches the Figma "Scan Result" screen: rice, egg and anchovies counted; peanuts not counted.
const NASI_LEMAK: AnalyzeResponse = {
  request_id: 'mock-nasi-lemak',
  model_version: 'mock-0.1',
  image: { width: 960, height: 1280 },
  items: [
    { ...rice, bbox: { x: 0.35, y: 0.5, w: 0.28, h: 0.26 } },
    {
      item_id: 'i2',
      food_key: 'boiled_egg',
      display_name: 'Egg',
      confidence: 0.84,
      bbox: { x: 0.31, y: 0.37, w: 0.25, h: 0.16 },
      portion: {
        method: 'count',
        grams: 54,
        count: 1,
        label: '1 egg, about 54 g',
        is_estimate: true,
        source: 'SG Food Atlas FA0069 (54 g each)',
      },
      nutrition: { calories: 83.7, protein_g: 6.8, carbs_g: 0.6, fat_g: 5.7, fibre_g: 0.0 },
      nutrition_ref: 'foods/boiled_egg',
    },
    {
      item_id: 'i3',
      food_key: 'fried_anchovies',
      display_name: 'Anchovies',
      confidence: 0.77,
      bbox: { x: 0.44, y: 0.78, w: 0.21, h: 0.1 },
      portion: {
        method: 'standard_serving',
        grams: 15,
        count: null,
        label: 'Standard serving, 15 g',
        is_estimate: true,
        source: 'Standard serving',
      },
      nutrition: { calories: 45.0, protein_g: 7.0, carbs_g: 0.0, fat_g: 2.0, fibre_g: 0.0 },
      nutrition_ref: 'foods/fried_anchovies',
    },
    {
      item_id: 'i4',
      food_key: 'roasted_peanuts',
      display_name: 'Roasted Peanuts',
      confidence: 0.46,
      bbox: { x: 0.58, y: 0.64, w: 0.18, h: 0.2 },
      portion: {
        method: 'unavailable',
        grams: null,
        count: null,
        label: 'Portion not available',
        is_estimate: true,
        source: '',
      },
      nutrition: null,
      nutrition_ref: 'foods/roasted_peanuts',
    },
  ],
  totals: {
    calories: 388.7,
    protein_g: 19.2,
    carbs_g: 56.6,
    fat_g: 8.3,
    fibre_g: 0.8,
    is_partial: true,
    items_counted: 3,
    items_total: 4,
  },
  warnings: ['portion_unavailable_for_some_items', 'partial_total', 'low_confidence_items'],
};

export function getMockResponse(scenario: MockScenario): AnalyzeResponse {
  const map = { nasi_lemak: NASI_LEMAK, rice_and_egg: RICE_AND_EGG, partial: PARTIAL, empty: EMPTY };
  // Return a copy so screens can never mutate the shared fixture.
  return JSON.parse(JSON.stringify(map[scenario] ?? RICE_AND_EGG)) as AnalyzeResponse;
}

/** Used by "Add missing food" while the Firestore "foods" collection is empty. */
export const MOCK_FOODS: FoodRecord[] = FOODS;
