// PLACEHOLDER nutrition reference data (per 100 g), used until the Firestore "foods"
// collection is seeded with SG FoodID values (roadmap step 5). Document ID = foodKey.
// None of these numbers are final; they only need to be plausible for testing the app.

import type { FoodRecord } from '@/src/types/app';

const food = (
  foodKey: string,
  displayName: string,
  kcal: number,
  carbs: number,
  fat: number,
  protein: number,
  fibre: number,
  standardServingG: number | null,
): FoodRecord => ({
  foodKey,
  displayName,
  caloriesPer100g: kcal,
  carbsPer100g: carbs,
  fatPer100g: fat,
  proteinPer100g: protein,
  fibrePer100g: fibre,
  standardServingG,
  source: 'Placeholder (not SG FoodID yet)',
});

export const FOODS: FoodRecord[] = [
  food('white_rice', 'Plain White Rice', 130, 28, 0.3, 2.7, 0.4, 200),
  food('boiled_egg', 'Boiled Egg', 155, 1.1, 10.6, 12.6, 0, 54),
  food('fried_egg', 'Fried Egg', 196, 0.8, 15, 13.6, 0, 60),
  food('fried_anchovies', 'Anchovies', 300, 0, 13.3, 46.7, 0, 15),
  food('roasted_peanuts', 'Roasted Peanuts', 585, 21, 50, 26, 8, 30),
  food('sambal', 'Sambal', 230, 18, 16, 3, 3, 20),
  food('sambal_ikan_bilis', 'Sambal Ikan Bilis', 255, 14, 17, 12, 2, 30),
  food('sambal_sotong', 'Sambal Sotong', 180, 9, 10, 14, 1, 60),
  food('fried_chicken', 'Fried Chicken', 250, 8, 15, 20, 0.3, 100),
  food('cucumber_slices', 'Cucumber Slices', 15, 3.6, 0.1, 0.7, 0.5, 40),
  food('nasi_kerabu_rice', 'Blue Rice (Nasi Kerabu)', 135, 29, 0.6, 2.8, 0.6, 200),
  food('ayam_percik', 'Ayam Percik', 208, 4, 12, 21, 0.2, 120),
  food('ulam_kerisik', 'Ulam with Kerisik', 180, 8, 15, 3, 4, 50),
  food('stir_fried_vegetables', 'Stir-fried Vegetables', 75, 7, 4.5, 2.5, 2.5, 100),
  food('fried_noodles', 'Fried Noodles (Mee Goreng)', 190, 25, 7.5, 5.5, 1.5, 200),
  food('roti_canai', 'Roti Canai', 300, 40, 12, 7, 2, 95),
  food('curry_chicken', 'Chicken Curry', 160, 4, 10, 14, 1, 150),
  food('chicken_satay', 'Chicken Satay', 220, 6, 12, 22, 0.5, 100),
  food('teh_tarik', 'Teh Tarik', 60, 10, 1.8, 1.2, 0, 250),
  food('banana', 'Banana', 89, 23, 0.3, 1.1, 2.6, 120),
];

/** Shown under "Common foods" in Add a Food. */
export const COMMON_FOOD_KEYS = ['fried_chicken', 'cucumber_slices', 'white_rice', 'boiled_egg', 'sambal'];

export function findFood(foodKey: string): FoodRecord | undefined {
  return FOODS.find((f) => f.foodKey === foodKey);
}
