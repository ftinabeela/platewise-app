// Mirrors "PlateWise API Contract v0.2" (project doc).
// If the contract changes, change the contract first, then this file.

export type PortionMethod = 'count' | 'ps_ref_band' | 'standard_serving' | 'unavailable';

export interface Nutrition {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
}

/** Fractions of the image (0 to 1). Origin top-left; x/y is the top-left corner. */
export interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Portion {
  method: PortionMethod;
  grams: number | null;
  count: number | null;
  label: string;
  is_estimate: boolean;
  /** The reference the grams came from, e.g. "SG Food Atlas FA0193". null when method is "unavailable". */
  source: string | null;
}

export interface DetectedItem {
  item_id: string;
  food_key: string;
  display_name: string;
  confidence: number;
  bbox: BBox;
  portion: Portion;
  /** null when portion.method is "unavailable". Never zeros. */
  nutrition: Nutrition | null;
  nutrition_ref: string;
}

export interface Totals extends Nutrition {
  is_partial: boolean;
  items_counted: number;
  items_total: number;
}

export interface AnalyzeResponse {
  request_id: string;
  model_version: string;
  image: { width: number; height: number };
  items: DetectedItem[];
  totals: Totals;
  warnings: string[];
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}
