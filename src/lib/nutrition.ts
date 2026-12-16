// Same arithmetic as the backend (contract: nutrient = grams x per_100g / 100, 1 decimal place).
// Used when the user adds or removes an item on the results screen.

import type { DetectedItem, Nutrition, Totals } from '@/src/types/api';
import type { FoodRecord, ScanItem } from '@/src/types/app';

export const round1 = (n: number): number => Math.round(n * 10) / 10;

/** True when every nutrient per 100 g is known (SG FoodID has no fibre value for a few foods). */
export function hasFullNutrition(food: FoodRecord): boolean {
  return [food.caloriesPer100g, food.proteinPer100g, food.carbsPer100g, food.fatPer100g, food.fibrePer100g].every(
    (v) => typeof v === 'number' && Number.isFinite(v),
  );
}

/** nutrient = grams x per_100g / 100. null if any value is missing: never a made-up zero. */
export function nutritionForGrams(food: FoodRecord, grams: number): Nutrition | null {
  if (!hasFullNutrition(food)) return null;
  const f = grams / 100;
  return {
    calories: round1(food.caloriesPer100g * f),
    protein_g: round1(food.proteinPer100g * f),
    carbs_g: round1(food.carbsPer100g * f),
    fat_g: round1(food.fatPer100g * f),
    fibre_g: round1((food.fibrePer100g as number) * f),
  };
}

/** A manual food gets a portion only if it has a documented standard serving and full nutrition. */
export function canEstimateManually(food: FoodRecord): boolean {
  return food.standardServingG != null && food.standardServingG > 0 && hasFullNutrition(food);
}

export function recomputeTotals(items: ScanItem[]): Totals {
  const counted = items.filter((i) => i.nutrition !== null);
  const sum = (key: keyof Nutrition): number =>
    round1(counted.reduce((total, i) => total + (i.nutrition as Nutrition)[key], 0));

  return {
    calories: sum('calories'),
    protein_g: sum('protein_g'),
    carbs_g: sum('carbs_g'),
    fat_g: sum('fat_g'),
    fibre_g: sum('fibre_g'),
    is_partial: counted.length < items.length,
    items_counted: counted.length,
    items_total: items.length,
  };
}

export function fromDetected(items: DetectedItem[]): ScanItem[] {
  return items.map((i) => ({ ...i, source: 'detected' as const }));
}

/**
 * A food the user added by hand. Same rule as the backend (Backend Notes decision 9):
 * with a documented standard serving it is counted at that weight; without one the portion
 * is "unavailable", grams and nutrition are null, and the meal shows a "Partial total".
 * There is no default weight.
 */
export function manualItem(food: FoodRecord, itemId: string): ScanItem {
  const base = {
    item_id: itemId,
    source: 'manual' as const,
    food_key: food.foodKey,
    display_name: food.displayName,
    confidence: null,
    bbox: null,
    nutrition_ref: `foods/${food.foodKey}`,
  };

  if (!canEstimateManually(food)) {
    return {
      ...base,
      portion: { method: 'unavailable', grams: null, count: null, label: 'Portion not available', is_estimate: true, source: null },
      nutrition: null,
    };
  }

  const grams = food.standardServingG as number;
  return {
    ...base,
    portion: {
      method: 'standard_serving',
      grams,
      count: null,
      label: `1 serving, about ${grams} g`,
      is_estimate: true,
      source: 'Standard serving (added manually)',
    },
    nutrition: nutritionForGrams(food, grams),
  };
}
