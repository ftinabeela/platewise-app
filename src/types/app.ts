// App-side types that are not part of the backend response.
// Firestore document shapes follow docs/api-contract.md section 7.

import type { AnalyzeResponse, BBox, Nutrition, Portion, PortionMethod } from '@/src/types/api';

/**
 * One row on the results screen. Detected items come from the backend;
 * manual items are added by the user ("Add missing food") and have no box or confidence.
 */
export interface ScanItem {
  item_id: string;
  source: 'detected' | 'manual';
  food_key: string;
  display_name: string;
  confidence: number | null;
  bbox: BBox | null;
  portion: Portion;
  nutrition: Nutrition | null;
  nutrition_ref: string;
}

/** A document in the Firestore "foods" collection. Document ID = foodKey. */
export interface FoodRecord {
  foodKey: string;
  displayName: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  /** null for the few foods SG FoodID gives no fibre value for. */
  fibrePer100g: number | null;
  /** Documented standard serving, if any. Manually added foods without one are "unavailable". */
  standardServingG: number | null;
  /** Where the values came from, for example "SG FoodID". */
  source?: string;
  preparation?: string;
}

/** The photo and result currently being reviewed on the results screen. */
export interface ScanSession {
  imageUri: string;
  /** Size of the prepared (resized) image, used to place boxes correctly. */
  imageWidth: number;
  imageHeight: number;
  response: AnalyzeResponse;
  /** Current list after the user added or removed foods. */
  items: ScanItem[];
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** meals/{mealID}/foodItems/{itemID} (contract section 7). */
export interface MealFoodItem {
  itemID: string;
  source: 'detected' | 'manual';
  foodKey: string;
  displayName: string;
  confidenceScore: number | null;
  portionMethod: PortionMethod;
  grams: number | null;
  /** Text shown under the name, for example "About 200 g". */
  portionLabel: string;
  isEstimate: boolean;
  calories: number | null;
  protein: number | null;
  carbohydrates: number | null;
  fat: number | null;
  fibre: number | null;
  nutritionRef: string;
  /** Box on the meal photo (fractions), used to crop the food's thumbnail. Null for manual foods. */
  bbox?: BBox | null;
}

/** Local placeholder photos for the sample meals (the real app stores no photo yet). */
export type SampleImageKey = 'nasi_kerabu' | 'nasi_lemak' | 'nasi_campur' | 'rice_egg' | 'plain_rice';

/** meals/{mealID} (contract section 7). Dates are stored as epoch milliseconds locally. */
export interface Meal {
  id: string;
  userID: string;
  /** Firebase Storage download URL, or a small JPEG data URI if the upload failed, or null. */
  imageURL: string | null;
  /** Photo width ÷ height, so food thumbnails can be cropped from it. */
  imageAspect?: number | null;
  photoStatus: 'not_stored' | 'stored';
  mealDate: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFibre: number;
  isPartial: boolean;
  itemCount: number;
  isFavourite: boolean;
  title: string;
  mealType: MealType;
  foodItems: MealFoodItem[];
  /** Demo only: which bundled photo to show for a sample meal. */
  sampleImage?: SampleImageKey;
}

export type NotificationType = 'meal' | 'reminder' | 'tip';

/** users/{uid}/notifications/{id} (proposed, docs/figma-map.md). */
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  mealId?: string;
  createdAt: number;
  read: boolean;
}

export type ReminderKey = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface ReminderTime {
  /** 24-hour "HH:MM". */
  time: string;
  enabled: boolean;
}

export interface MacroTargets {
  carbs: number;
  fat: number;
  protein: number;
}

/** users/{uid}/settings (proposed, docs/figma-map.md). */
export interface AppSettings {
  reminders: boolean;
  reminderTimes: Record<ReminderKey, ReminderTime>;
  dailyTips: boolean;
  showBoxes: boolean;
  checkLowConfidence: boolean;
  savePhotos: boolean;
  weightUnit: 'kg' | 'lb';
  energyUnit: 'kcal' | 'kJ';
  macroTargets: MacroTargets;
  /** Profile picture file on this phone (no cloud copy until Firebase Storage is on). */
  avatarUri: string | null;
}

export interface WeightEntry {
  date: number;
  kg: number;
}
