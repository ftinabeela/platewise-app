// Nutrition reference data (per 100 g) from SG FoodID: the same 64 foods as backend/data/foods_seed.json
// (generated from it). Keys are the YOLO class names (food_key). The app reads Firestore "foods" first
// and uses this bundled copy when that collection is empty or unreachable, so Add a Food always works.
// Not mock data: values are the real ones Fatin and Dina filled in.

import type { FoodRecord } from '@/src/types/app';

export const FOODS: FoodRecord[] = [
  { foodKey: "anchovies", displayName: "Anchovies", caloriesPer100g: 303.0, proteinPer100g: 64.88, carbsPer100g: 1.42, fatPer100g: 4.24, fibrePer100g: 0.0, standardServingG: null, source: "SG FoodID" },
  { foodKey: "apple", displayName: "Apple", caloriesPer100g: 57.0, proteinPer100g: 0.2, carbsPer100g: 12.7, fatPer100g: 0.0, fibrePer100g: 2.7, standardServingG: null, source: "SG FoodID" },
  { foodKey: "apple_green", displayName: "Apple green", caloriesPer100g: 48.0, proteinPer100g: 0.3, carbsPer100g: 10.8, fatPer100g: 0.0, fibrePer100g: 2.4, standardServingG: null, source: "SG FoodID" },
  { foodKey: "banana", displayName: "Banana", caloriesPer100g: 94.0, proteinPer100g: 1.4, carbsPer100g: 19.6, fatPer100g: 0.2, fibrePer100g: 2.2, standardServingG: 106, source: "SG FoodID" },
  { foodKey: "battered_prawn", displayName: "Battered prawn", caloriesPer100g: 261.0, proteinPer100g: 10.65, carbsPer100g: 16.61, fatPer100g: 16.87, fibrePer100g: 0.76, standardServingG: null, source: "SG FoodID" },
  { foodKey: "beef", displayName: "Beef", caloriesPer100g: 178.0, proteinPer100g: 31.9, carbsPer100g: 0.0, fatPer100g: 5.5, fibrePer100g: 0.0, standardServingG: null, source: "SG FoodID" },
  { foodKey: "bell_pepper", displayName: "Bell pepper", caloriesPer100g: 16.0, proteinPer100g: 0.9, carbsPer100g: 2.5, fatPer100g: 0.0, fibrePer100g: 1.5, standardServingG: null, source: "SG FoodID" },
  { foodKey: "boiled_egg", displayName: "Boiled egg", caloriesPer100g: 155.0, proteinPer100g: 12.58, carbsPer100g: 1.12, fatPer100g: 10.61, fibrePer100g: 0.0, standardServingG: 54, source: "SG FoodID" },
  { foodKey: "bread", displayName: "Bread", caloriesPer100g: 255.0, proteinPer100g: 9.7, carbsPer100g: 48.94, fatPer100g: 2.74, fibrePer100g: 2.54, standardServingG: null, source: "SG FoodID" },
  { foodKey: "broccoli", displayName: "Broccoli", caloriesPer100g: 34.0, proteinPer100g: 2.82, carbsPer100g: 6.64, fatPer100g: 0.37, fibrePer100g: 2.6, standardServingG: null, source: "SG FoodID" },
  { foodKey: "cabbage", displayName: "Cabbage", caloriesPer100g: 23.0, proteinPer100g: 1.27, carbsPer100g: 5.51, fatPer100g: 0.06, fibrePer100g: 1.9, standardServingG: null, source: "SG FoodID" },
  { foodKey: "calamansi", displayName: "Calamansi", caloriesPer100g: 30.0, proteinPer100g: 0.7, carbsPer100g: 10.54, fatPer100g: 0.2, fibrePer100g: 2.8, standardServingG: null, source: "SG FoodID" },
  { foodKey: "carrot", displayName: "Carrot", caloriesPer100g: 41.0, proteinPer100g: 0.93, carbsPer100g: 9.58, fatPer100g: 0.24, fibrePer100g: 2.8, standardServingG: null, source: "SG FoodID" },
  { foodKey: "celery", displayName: "Celery", caloriesPer100g: 14.0, proteinPer100g: 0.69, carbsPer100g: 2.97, fatPer100g: 0.17, fibrePer100g: 1.6, standardServingG: null, source: "SG FoodID" },
  { foodKey: "cereal", displayName: "Cereal", caloriesPer100g: 407.0, proteinPer100g: 5.18, carbsPer100g: 84.42, fatPer100g: 4.88, fibrePer100g: 1.62, standardServingG: null, source: "SG FoodID" },
  { foodKey: "cheese", displayName: "Cheese", caloriesPer100g: 300.0, proteinPer100g: 18.2, carbsPer100g: 1.9, fatPer100g: 23.9, fibrePer100g: 0.0, standardServingG: null, source: "SG FoodID" },
  { foodKey: "cherry_tomato", displayName: "Cherry tomato", caloriesPer100g: 22.0, proteinPer100g: 0.9, carbsPer100g: 5.2, fatPer100g: 0.0, fibrePer100g: 1.7, standardServingG: null, source: "SG FoodID" },
  { foodKey: "chicken", displayName: "Chicken", caloriesPer100g: 175.0, proteinPer100g: 24.6, carbsPer100g: 0.0, fatPer100g: 8.5, fibrePer100g: 0.0, standardServingG: null, source: "SG FoodID" },
  { foodKey: "chicken_rice", displayName: "Chicken rice", caloriesPer100g: 147.0, proteinPer100g: 5.95, carbsPer100g: 21.88, fatPer100g: 3.6, fibrePer100g: 1.57, standardServingG: null, source: "SG FoodID" },
  { foodKey: "chilli", displayName: "Chilli", caloriesPer100g: 48.0, proteinPer100g: 1.4, carbsPer100g: 4.2, fatPer100g: 0.4, fibrePer100g: 10.6, standardServingG: null, source: "SG FoodID" },
  { foodKey: "coleslaw", displayName: "Coleslaw", caloriesPer100g: 115.0, proteinPer100g: 0.75, carbsPer100g: 6.41, fatPer100g: 9.62, fibrePer100g: 1.5, standardServingG: null, source: "SG FoodID" },
  { foodKey: "cream_soup", displayName: "Cream soup", caloriesPer100g: 53.0, proteinPer100g: 1.5, carbsPer100g: 6.0, fatPer100g: 2.6, fibrePer100g: 0.2, standardServingG: null, source: "SG FoodID" },
  { foodKey: "crispy_chicken", displayName: "Crispy chicken", caloriesPer100g: 222.0, proteinPer100g: 31.84, carbsPer100g: 1.64, fatPer100g: 8.87, fibrePer100g: 0.1, standardServingG: null, source: "SG FoodID" },
  { foodKey: "cucumber", displayName: "Cucumber", caloriesPer100g: 15.0, proteinPer100g: 0.65, carbsPer100g: 3.63, fatPer100g: 0.11, fibrePer100g: 0.5, standardServingG: null, source: "SG FoodID" },
  { foodKey: "curry_leaf", displayName: "Curry leaf", caloriesPer100g: 125.0, proteinPer100g: 4.15, carbsPer100g: 2.4, fatPer100g: 10.95, fibrePer100g: null, standardServingG: null, source: "SG FoodID" },
  { foodKey: "egg", displayName: "Egg", caloriesPer100g: 234.0, proteinPer100g: 15.75, carbsPer100g: 1.22, fatPer100g: 18.15, fibrePer100g: 1.23, standardServingG: null, source: "SG FoodID" },
  { foodKey: "egg_tart", displayName: "Egg tart", caloriesPer100g: 356.0, proteinPer100g: 6.66, carbsPer100g: 33.53, fatPer100g: 21.5, fibrePer100g: 1.03, standardServingG: 70, source: "SG FoodID" },
  { foodKey: "fish_cake", displayName: "Fish cake", caloriesPer100g: 92.0, proteinPer100g: 13.5, carbsPer100g: 2.1, fatPer100g: 3.3, fibrePer100g: 1.2, standardServingG: null, source: "SG FoodID" },
  { foodKey: "fishball", displayName: "Fishball", caloriesPer100g: 75.0, proteinPer100g: 10.3, carbsPer100g: 5.38, fatPer100g: 1.4, fibrePer100g: 0.2, standardServingG: 16, source: "SG FoodID" },
  { foodKey: "fried_chicken", displayName: "Fried chicken", caloriesPer100g: 222.0, proteinPer100g: 31.84, carbsPer100g: 1.64, fatPer100g: 8.87, fibrePer100g: 0.1, standardServingG: null, source: "SG FoodID" },
  { foodKey: "fried_fish", displayName: "Fried fish", caloriesPer100g: 228.0, proteinPer100g: 25.6, carbsPer100g: 0.24, fatPer100g: 13.8, fibrePer100g: 0.7, standardServingG: null, source: "SG FoodID" },
  { foodKey: "fried_onion", displayName: "Fried onion", caloriesPer100g: 571.0, proteinPer100g: 4.0, carbsPer100g: 43.0, fatPer100g: 43.0, fibrePer100g: null, standardServingG: null, source: "Commercial product label (not SG FoodID)" },
  { foodKey: "fried_prawn", displayName: "Fried prawn", caloriesPer100g: 261.0, proteinPer100g: 10.65, carbsPer100g: 16.61, fatPer100g: 16.87, fibrePer100g: 0.76, standardServingG: null, source: "SG FoodID" },
  { foodKey: "fried_tauhu", displayName: "Fried tauhu", caloriesPer100g: 147.0, proteinPer100g: 16.76, carbsPer100g: 0.66, fatPer100g: 8.63, fibrePer100g: 1.7, standardServingG: null, source: "SG FoodID" },
  { foodKey: "fries", displayName: "Fries", caloriesPer100g: 327.0, proteinPer100g: 4.12, carbsPer100g: 31.13, fatPer100g: 19.8, fibrePer100g: 3.92, standardServingG: null, source: "SG FoodID" },
  { foodKey: "garlic_chives", displayName: "Garlic chives", caloriesPer100g: 26.0, proteinPer100g: 2.26, carbsPer100g: 2.2, fatPer100g: 0.25, fibrePer100g: 3.2, standardServingG: null, source: "SG FoodID" },
  { foodKey: "grape", displayName: "Grape", caloriesPer100g: 65.0, proteinPer100g: 0.8, carbsPer100g: 15.6, fatPer100g: 0.0, fibrePer100g: 0.8, standardServingG: null, source: "SG FoodID" },
  { foodKey: "grilled_salmon", displayName: "Grilled salmon", caloriesPer100g: 258.0, proteinPer100g: 22.9, carbsPer100g: 0.0, fatPer100g: 18.6, fibrePer100g: 0.0, standardServingG: 87, source: "SG FoodID" },
  { foodKey: "kebab", displayName: "Kebab", caloriesPer100g: 195.0, proteinPer100g: 8.19, carbsPer100g: 16.62, fatPer100g: 10.2, fibrePer100g: 2.24, standardServingG: null, source: "SG FoodID" },
  { foodKey: "kueh_salat", displayName: "Kueh salat", caloriesPer100g: 151.0, proteinPer100g: 3.3, carbsPer100g: 24.2, fatPer100g: 4.5, fibrePer100g: 1.9, standardServingG: 67, source: "SG FoodID" },
  { foodKey: "lemon", displayName: "Lemon", caloriesPer100g: 29.0, proteinPer100g: 1.1, carbsPer100g: 9.32, fatPer100g: 0.3, fibrePer100g: 2.8, standardServingG: null, source: "SG FoodID" },
  { foodKey: "lettuce", displayName: "Lettuce", caloriesPer100g: 13.0, proteinPer100g: 1.33, carbsPer100g: 2.26, fatPer100g: 0.22, fibrePer100g: 0.9, standardServingG: null, source: "SG FoodID" },
  { foodKey: "milk", displayName: "Milk", caloriesPer100g: 67.0, proteinPer100g: 3.39, carbsPer100g: 5.15, fatPer100g: 3.53, fibrePer100g: 0.0, standardServingG: null, source: "SG FoodID" },
  { foodKey: "mushroom", displayName: "Mushroom", caloriesPer100g: 28.0, proteinPer100g: 2.17, carbsPer100g: 5.29, fatPer100g: 0.47, fibrePer100g: 2.2, standardServingG: null, source: "SG FoodID" },
  { foodKey: "mushroom_soup", displayName: "Mushroom soup", caloriesPer100g: 56.0, proteinPer100g: 1.9, carbsPer100g: 4.2, fatPer100g: 3.35, fibrePer100g: 0.61, standardServingG: null, source: "SG FoodID" },
  { foodKey: "noodle", displayName: "Noodle", caloriesPer100g: 138.0, proteinPer100g: 4.54, carbsPer100g: 25.16, fatPer100g: 2.07, fibrePer100g: 1.2, standardServingG: null, source: "SG FoodID" },
  { foodKey: "oat", displayName: "Oat", caloriesPer100g: 71.0, proteinPer100g: 2.54, carbsPer100g: 12.0, fatPer100g: 1.52, fibrePer100g: 1.7, standardServingG: null, source: "SG FoodID" },
  { foodKey: "onion", displayName: "Onion", caloriesPer100g: 40.0, proteinPer100g: 1.1, carbsPer100g: 9.34, fatPer100g: 0.1, fibrePer100g: 1.7, standardServingG: null, source: "SG FoodID" },
  { foodKey: "parsley", displayName: "Parsley", caloriesPer100g: 36.0, proteinPer100g: 2.97, carbsPer100g: 6.33, fatPer100g: 0.79, fibrePer100g: 3.3, standardServingG: null, source: "SG FoodID" },
  { foodKey: "peanuts", displayName: "Peanuts", caloriesPer100g: 599.0, proteinPer100g: 28.03, carbsPer100g: 15.26, fatPer100g: 52.5, fibrePer100g: 9.4, standardServingG: null, source: "SG FoodID" },
  { foodKey: "popcorn", displayName: "Popcorn", caloriesPer100g: 470.0, proteinPer100g: 9.1, carbsPer100g: 49.6, fatPer100g: 24.4, fibrePer100g: 8.5, standardServingG: null, source: "SG FoodID" },
  { foodKey: "porridge", displayName: "Porridge", caloriesPer100g: 38.0, proteinPer100g: 1.2, carbsPer100g: 7.7, fatPer100g: 0.3, fibrePer100g: 0.4, standardServingG: null, source: "SG FoodID" },
  { foodKey: "potato", displayName: "Potato", caloriesPer100g: 62.0, proteinPer100g: 1.5, carbsPer100g: 12.1, fatPer100g: 0.1, fibrePer100g: 2.0, standardServingG: null, source: "SG FoodID" },
  { foodKey: "prawn", displayName: "Prawn", caloriesPer100g: 111.0, proteinPer100g: 24.67, carbsPer100g: 0.0, fatPer100g: 1.28, fibrePer100g: 0.0, standardServingG: null, source: "SG FoodID" },
  { foodKey: "rendang_chicken", displayName: "Rendang chicken", caloriesPer100g: 217.0, proteinPer100g: 17.1, carbsPer100g: 4.2, fatPer100g: 14.6, fibrePer100g: 0.3, standardServingG: null, source: "SG FoodID" },
  { foodKey: "rice", displayName: "Rice", caloriesPer100g: 130.0, proteinPer100g: 2.69, carbsPer100g: 28.2, fatPer100g: 0.28, fibrePer100g: 0.4, standardServingG: null, source: "SG FoodID" },
  { foodKey: "sambal", displayName: "Sambal", caloriesPer100g: 218.0, proteinPer100g: 3.51, carbsPer100g: 27.63, fatPer100g: 9.5, fibrePer100g: 3.87, standardServingG: 17, source: "SG FoodID" },
  { foodKey: "sliced_watermelon", displayName: "Sliced watermelon", caloriesPer100g: 30.0, proteinPer100g: 0.61, carbsPer100g: 7.55, fatPer100g: 0.15, fibrePer100g: 0.4, standardServingG: null, source: "SG FoodID" },
  { foodKey: "spinach", displayName: "Spinach", caloriesPer100g: 23.0, proteinPer100g: 2.97, carbsPer100g: 3.75, fatPer100g: 0.26, fibrePer100g: 2.4, standardServingG: null, source: "SG FoodID" },
  { foodKey: "spring_onion", displayName: "Spring onion", caloriesPer100g: 30.0, proteinPer100g: 1.7, carbsPer100g: 4.6, fatPer100g: 0.2, fibrePer100g: 2.2, standardServingG: null, source: "SG FoodID" },
  { foodKey: "tartar", displayName: "Tartar", caloriesPer100g: 229.0, proteinPer100g: 0.78, carbsPer100g: 19.35, fatPer100g: 16.3, fibrePer100g: 0.71, standardServingG: null, source: "SG FoodID" },
  { foodKey: "tomato", displayName: "Tomato", caloriesPer100g: 18.0, proteinPer100g: 0.88, carbsPer100g: 3.89, fatPer100g: 0.2, fibrePer100g: 1.2, standardServingG: null, source: "SG FoodID" },
  { foodKey: "watermelon", displayName: "Watermelon", caloriesPer100g: 30.0, proteinPer100g: 0.61, carbsPer100g: 7.55, fatPer100g: 0.15, fibrePer100g: 0.4, standardServingG: null, source: "SG FoodID" },
  { foodKey: "wholegrain_bread", displayName: "Wholegrain bread", caloriesPer100g: 246.0, proteinPer100g: 11.78, carbsPer100g: 41.76, fatPer100g: 3.96, fibrePer100g: 5.4, standardServingG: null, source: "SG FoodID" },
];

/** Shown in "Add a Food" before the user types (24 foods, in this order; keys missing from the food list are skipped). */
export const COMMON_FOOD_KEYS = [
  'rice', 'chicken_rice', 'noodle', 'bread', 'egg', 'boiled_egg',
  'fried_chicken', 'crispy_chicken', 'rendang_chicken', 'fried_fish', 'fried_prawn', 'fried_tauhu',
  'fish_cake', 'fishball', 'sambal', 'anchovies', 'peanuts',
  'cucumber', 'tomato', 'carrot', 'cabbage', 'fries', 'banana', 'apple',
];

export function findFood(foodKey: string): FoodRecord | undefined {
  return FOODS.find((f) => f.foodKey === foodKey);
}
