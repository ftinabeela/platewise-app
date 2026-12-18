// Turns a reviewed scan into a saved meal (contract section 7) and works out the
// numbers the meal cards show.

import { round1 } from '@/src/lib/nutrition';
import type { Totals } from '@/src/types/api';
import type { Meal, MealFoodItem, MealType, ScanItem } from '@/src/types/app';

export function toMealFoodItem(item: ScanItem): MealFoodItem {
  return {
    itemID: item.item_id,
    source: item.source,
    foodKey: item.food_key,
    displayName: item.display_name,
    confidenceScore: item.confidence,
    portionMethod: item.portion.method,
    grams: item.portion.grams,
    portionLabel: item.portion.label,
    isEstimate: item.portion.is_estimate,
    calories: item.nutrition?.calories ?? null,
    protein: item.nutrition?.protein_g ?? null,
    carbohydrates: item.nutrition?.carbs_g ?? null,
    fat: item.nutrition?.fat_g ?? null,
    fibre: item.nutrition?.fibre_g ?? null,
    nutritionRef: item.nutrition_ref,
    bbox: item.bbox ?? null,
    // Firestore does not accept undefined, so every new field is null or false when unused.
    count: item.portion.method === 'count' ? (item.portion.count ?? null) : null,
    isEdited: item.edited ?? false,
    size: item.source === 'custom' ? (item.size ?? null) : null,
  };
}

/** Back to a result row, so a saved meal reuses the same Food Row component. */
export function toScanItem(f: MealFoodItem): ScanItem {
  const counted = f.calories != null;
  return {
    item_id: f.itemID,
    source: f.source,
    food_key: f.foodKey,
    display_name: f.displayName,
    confidence: f.confidenceScore,
    bbox: f.bbox ?? null,
    portion: {
      method: f.portionMethod,
      grams: f.grams,
      count: f.count ?? null,
      label: f.portionLabel,
      is_estimate: f.isEstimate,
      source: null, // not stored on saved meals
    },
    nutrition: counted
      ? {
          calories: f.calories ?? 0,
          protein_g: f.protein ?? 0,
          carbs_g: f.carbohydrates ?? 0,
          fat_g: f.fat ?? 0,
          fibre_g: f.fibre ?? 0,
        }
      : null,
    nutrition_ref: f.nutritionRef,
    edited: f.isEdited ?? false,
    size: f.size ?? null,
  };
}

export function buildMeal(args: {
  id: string;
  uid: string;
  items: ScanItem[];
  totals: Totals;
  mealDate: number;
  mealType: MealType;
  title: string;
  /** Small JPEG as a data URI (src/lib/thumbnail.ts), or null when the user does not save photos. */
  imageURL?: string | null;
  /** Photo width ÷ height. */
  imageAspect?: number | null;
}): Meal {
  const { id, uid, items, totals, mealDate, mealType, title } = args;
  const imageURL = args.imageURL ?? null;
  return {
    id,
    userID: uid,
    imageURL,
    imageAspect: imageURL ? (args.imageAspect ?? null) : null,
    photoStatus: imageURL ? 'stored' : 'not_stored',
    mealDate,
    totalCalories: round1(totals.calories),
    totalProtein: round1(totals.protein_g),
    totalCarbs: round1(totals.carbs_g),
    totalFat: round1(totals.fat_g),
    totalFibre: round1(totals.fibre_g),
    isPartial: totals.is_partial,
    itemCount: items.length,
    isFavourite: false,
    title,
    mealType,
    foodItems: items.map(toMealFoodItem),
  };
}

/** Carbs / Fat / Protein as % of the meal's calories (Scan Card). Adds up to 100. */
export function macroPercents(carbs: number, fat: number, protein: number) {
  const c = carbs * 4;
  const f = fat * 9;
  const p = protein * 4;
  const sum = c + f + p;
  if (sum <= 0) return { carbs: 0, fat: 0, protein: 0 };
  const carbsPct = round1((c / sum) * 100);
  const fatPct = round1((f / sum) * 100);
  return { carbs: carbsPct, fat: fatPct, protein: round1(100 - carbsPct - fatPct) };
}

/** "Roasted Peanuts not counted · estimates" for a partial meal. */
export function notCountedNote(meal: Meal): string {
  const missing = meal.foodItems.filter((f) => f.calories == null).map((f) => f.displayName);
  if (missing.length === 0) return 'All portions are estimates';
  return `${missing.join(', ')} not counted · estimates`;
}

export function newId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
