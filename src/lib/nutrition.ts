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

// ---------------------------------------------------------------------------
// Quantity stepper (count foods only)
// ---------------------------------------------------------------------------

/** Largest number of pieces the stepper allows. */
export const MAX_COUNT = 20;

/** Foods counted by piece (slices, eggs, prawns...). Foods sized in grams (fries, rice, curry) never are. */
export function isCountItem(item: ScanItem): boolean {
  return (
    item.source !== 'custom' &&
    item.portion.method === 'count' &&
    item.portion.count != null &&
    item.portion.count > 0 &&
    item.portion.grams != null &&
    item.nutrition !== null
  );
}

/** Eggs go up and down by half; everything else by one piece. */
export function countStep(item: ScanItem): number {
  return /egg/i.test(item.food_key) ? 0.5 : 1;
}

/** 1 -> "1", 0.5 -> "½", 1.5 -> "1½". */
export function formatCount(count: number): string {
  const whole = Math.floor(count);
  const half = count - whole >= 0.25;
  if (whole === 0) return half ? '½' : '0';
  return half ? `${whole}½` : String(whole);
}

function pluralOf(word: string): string {
  return /(s|x|ch|sh)$/i.test(word) ? `${word}es` : `${word}s`;
}

function singularOf(word: string): string {
  if (/(ches|shes|xes|sses)$/i.test(word)) return word.slice(0, -2);
  if (/s$/i.test(word) && !/ss$/i.test(word)) return word.slice(0, -1);
  return word;
}

/** "3 slices, about 40 g" -> { unitOne: "slice", unitMany: "slices" }. The backend label carries the noun. */
export function unitNames(item: ScanItem): { unitOne: string; unitMany: string } {
  if (item.base) return { unitOne: item.base.unitOne, unitMany: item.base.unitMany };
  const m = item.portion.label.match(/^\s*[\d.]+\s+(.+?),\s*about/i);
  const noun = m ? m[1] : 'piece';
  return (item.portion.count ?? 1) === 1
    ? { unitOne: noun, unitMany: pluralOf(noun) }
    : { unitOne: singularOf(noun), unitMany: noun };
}

/** The text in the middle of the stepper: "2 slices", "1 egg", "1½ eggs". */
export function stepperLabel(item: ScanItem): string {
  const count = item.portion.count ?? 1;
  const { unitOne, unitMany } = unitNames(item);
  return `${formatCount(count)} ${count <= 1 ? unitOne : unitMany}`;
}

/**
 * Change the number of pieces. Grams and nutrition are always worked out from the starting values
 * (what the detector found), so tapping up and down never adds rounding error.
 */
export function setItemCount(item: ScanItem, wanted: number): ScanItem {
  if (!isCountItem(item)) return item;
  const step = countStep(item);
  const count = Math.min(MAX_COUNT, Math.max(step, Math.round(wanted / step) * step));
  const base = item.base ?? {
    count: item.portion.count as number,
    grams: item.portion.grams as number,
    nutrition: item.nutrition as Nutrition,
    ...unitNames(item),
  };
  const f = count / base.count;
  const grams = round1(base.grams * f);
  const n = base.nutrition;
  const nutrition: Nutrition = {
    calories: round1(n.calories * f),
    protein_g: round1(n.protein_g * f),
    carbs_g: round1(n.carbs_g * f),
    fat_g: round1(n.fat_g * f),
    fibre_g: round1(n.fibre_g * f),
  };
  const noun = count <= 1 ? base.unitOne : base.unitMany;
  return {
    ...item,
    base,
    edited: count !== base.count,
    portion: { ...item.portion, count, grams, label: `${formatCount(count)} ${noun}, about ${grams} g` },
    nutrition,
  };
}
