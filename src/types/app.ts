// App-side types that are not part of the backend contract.

import type { AnalyzeResponse, BBox, Nutrition, Portion } from '@/src/types/api';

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
  fibrePer100g: number;
  /** Documented standard serving, if any. Used for manually added items. */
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
}
