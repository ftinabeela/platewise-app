// Same arithmetic as the backend (contract: nutrient = grams x per_100g / 100, 1 decimal place).
// Used when the user adds or removes an item on the results screen.

import type { DetectedItem, Nutrition, Totals } from '@/src/types/api';
import type { FoodRecord, ScanItem } from '@/src/types/app';

export const round1 = (n: number): number => Math.round(n * 10) / 10;

export function nutritionForGrams(food: FoodRecord, grams: number): Nutrition {
  const f = grams / 100;
  return {
    calories: round1(food.caloriesPer100g * f),
    protein_g: round1(food.proteinPer100g * f),
    carbs_g: round1(food.carbsPer100g * f),
    fat_g: round1(food.fatPer100g * f),
    fibre_g: round1(food.fibrePer100g * f),
  };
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

/** A food the user added by hand. Uses the documented standard serving (100 g if none). */
export function manualItem(food: FoodRecord, itemId: string): ScanItem {
  const grams = food.standardServingG ?? 100;
  return {
    item_id: itemId,
    source: 'manual',
    food_key: food.foodKey,
    display_name: food.displayName,
    confidence: null,
    bbox: null,
    portion: {
      method: 'standard_serving',
      grams,
      count: null,
      label: `Standard serving, about ${grams} g`,
      is_estimate: true,
      source: 'Added manually',
    },
    nutrition: nutritionForGrams(food, grams),
    nutrition_ref: `foods/${food.foodKey}`,
  };
}
