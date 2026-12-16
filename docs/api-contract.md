# PlateWise API Contract v0.3

Status: agreed draft (1 Dec 2026). The React Native app and the Python (FastAPI + YOLO) backend both build to this. The app runs against a mock returning these exact shapes while the model is still training.

All nutrient values in the examples are **placeholders**, not final SG FoodID values.

Changes from v0.1: section 7 now covers saving meals without photos, favourites, and the extra meal totals; section 8 adds decisions 5 to 7.

Changes from v0.2 (1 Dec, prototype screens): a fourth mock fixture (section 6); `targetMode` and `setupComplete` on users; `mealType` on meals; `portionLabel` on food items; the new `notifications` and `settings` data (section 7, from docs/figma-map.md). The `/analyze` request and response are unchanged.

---

## 1. Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | App checks the backend is reachable; returns `{ "status": "ok", "model_version": "..." }` |
| POST | `/analyze` | Send one meal photo, get detected foods, portions, nutrition and totals |

Nothing else for now. Nutrition reference data lives in Firestore (`foods` collection). The app reads it directly for the "Add a Food" list, and the backend reads the same collection so both sides use one source of truth.

### Request: `POST /analyze`

- `multipart/form-data`
- field `image`: JPEG or PNG, max 8 MB. The app resizes the long edge to 1280 px and re-saves as JPEG before upload.
- header `Authorization: Bearer <Firebase ID token>`. The app always sends it. Backend verification is currently **off** (decision 2).

## 2. Response (200)

```json
{
  "request_id": "a1f3c2",
  "model_version": "mock-0.1",
  "image": { "width": 960, "height": 1280 },
  "items": [
    {
      "item_id": "i1",
      "food_key": "white_rice",
      "display_name": "Plain white rice",
      "confidence": 0.91,
      "bbox": { "x": 0.12, "y": 0.30, "w": 0.35, "h": 0.28 },
      "portion": {
        "method": "ps_ref_band",
        "grams": 200,
        "count": null,
        "label": "About 200 g",
        "is_estimate": true,
        "source": "SG Food Atlas FA0193"
      },
      "nutrition": { "calories": 260.0, "protein_g": 5.4, "carbs_g": 56.0, "fat_g": 0.6, "fibre_g": 0.8 },
      "nutrition_ref": "foods/white_rice"
    },
    {
      "item_id": "i2",
      "food_key": "boiled_egg",
      "display_name": "Boiled egg",
      "confidence": 0.84,
      "bbox": { "x": 0.55, "y": 0.34, "w": 0.18, "h": 0.15 },
      "portion": {
        "method": "count",
        "grams": 108,
        "count": 2,
        "label": "2 eggs, about 108 g",
        "is_estimate": true,
        "source": "SG Food Atlas FA0069 (54 g each)"
      },
      "nutrition": { "calories": 167.4, "protein_g": 13.6, "carbs_g": 1.2, "fat_g": 11.4, "fibre_g": 0.0 },
      "nutrition_ref": "foods/boiled_egg"
    }
  ],
  "totals": {
    "calories": 427.4, "protein_g": 19.0, "carbs_g": 57.2, "fat_g": 12.0, "fibre_g": 0.8,
    "is_partial": false, "items_counted": 2, "items_total": 2
  },
  "warnings": []
}
```

### Field rules

| Field | Rule |
|---|---|
| `food_key` | Permanent snake_case ID, identical to the YOLO class name and the Firestore `foods` document ID. Never reuse or rename one once it is in use. |
| `display_name` | Text for the UI only. The app never matches on it. |
| `confidence` | 0 to 1. Backend drops anything below 0.25. App flags items below 0.50 with a "Check this" badge. |
| `bbox` | Fractions of the image (0 to 1), origin top-left, `x`/`y` is the top-left corner. |
| `portion.method` | `count`, `ps_ref_band` (portion size snapped to one of a few reference portions), `standard_serving`, or `unavailable` |
| `portion.grams` | Number, or `null` when method is `unavailable` |
| `portion.count` | Only used for `count`; otherwise `null` |
| `portion.is_estimate` | Always `true` for now. The UI shows an "Estimated" badge. |
| `portion.source` | The exact reference the grams came from, for example "SG Food Atlas FA0193". `null` when method is `unavailable` |
| `nutrition` | `null` when portion is `unavailable`. Never send zeros in its place. |
| `totals.is_partial` | `true` if any item has `nutrition: null`. The UI then labels it "Partial total". |
| `warnings` | Array of strings from section 4 |

Calculation (backend and app): `nutrient = grams × per_100g ÷ 100`, rounded to 1 decimal place.

## 3. Errors

HTTP 4xx/5xx with `{ "error": { "code": "invalid_image", "message": "Could not read the uploaded image." } }`

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `invalid_image` | Missing, unreadable or wrong format |
| 401 | `unauthorized` | Bad or missing token (only when token check is on) |
| 413 | `image_too_large` | Over 8 MB |
| 500 | `analysis_failed` | Model or server error |
| 503 | `model_unavailable` | Weights not loaded yet |

No foods found is **not an error**: 200 with `items: []` and `warnings: ["no_food_detected"]`. The app shows the "No Food Found" screen.

## 4. Warning codes

`no_food_detected`, `low_confidence_items`, `partial_total`, `portion_unavailable_for_some_items`

## 5. TypeScript types (app side)

See `docs/reference-starter/src/types/api.ts`. It mirrors this contract exactly; change the contract first, then the types.

## 6. Mock fixtures for the app

0. **nasi_lemak** (default in the app): the Figma Scan Result. Rice, egg and anchovies counted; roasted peanuts at confidence 0.46 with `method: "unavailable"`, so the total is partial
1. **rice_and_egg**: the example in section 2
2. **partial**: rice with a portion, plus one item with `method: "unavailable"`, `nutrition: null` and confidence below 0.50
3. **empty**: `items: []` with `no_food_detected`

A single `EXPO_PUBLIC_USE_MOCK` flag switches between mock and real backend; nothing else changes. `EXPO_PUBLIC_MOCK_SCENARIO` picks the starting fixture, and while mock mode is on, Settings > Scanning > Mock result switches it at runtime for testing.

## 7. Firestore data

### `users/{uid}`

`username`, `email`, `gender` (`female` / `male`), `age`, `height` (cm), `currentWeight` (kg), `targetWeight` (kg), `targetCalories` (kcal), `targetMode` (`auto` recalculates from the details; `manual` keeps the user's number), `setupComplete` (false until Profile Setup is finished or skipped), `createdAt`

**`users/{uid}/settings`** (proposed): `reminders`, `reminderTimes` (breakfast / lunch / snack / dinner: `{ time: "HH:MM", enabled }`), `dailyTips`, `showBoxes`, `checkLowConfidence`, `savePhotos`, `weightUnit` (`kg` / `lb`), `energyUnit` (`kcal` / `kJ`), `macroTargets` (`{ carbs, fat, protein }` in %, adding up to 100). Weights are always stored in kg and energy in kcal; units only change the display.

**`users/{uid}/notifications/{id}`** (proposed): `type` (`meal` / `reminder` / `tip`), `title`, `body`, `mealId` (optional), `createdAt`, `read`.

### `foods/{food_key}` (nutrition reference, read-only for users)

`displayName`, `caloriesPer100g`, `proteinPer100g`, `carbsPer100g`, `fatPer100g`, `fibrePer100g`, `standardServingG` (or null), `source` (for example "SG FoodID"), `preparation`

### `meals/{mealID}` (written when the user taps Save Meal)

| Field | Value |
|---|---|
| `userID` | owner uid |
| `imageURL` | **`null` while photo storage is off** (decision 5). The UI shows a placeholder image. |
| `photoStatus` | `"not_stored"` now; `"stored"` once Storage is enabled |
| `mealDate` | server timestamp |
| `totalCalories`, `totalProtein`, `totalCarbs`, `totalFat`, `totalFibre` | from `totals` (stored so charts need one read per meal) |
| `isPartial` | from `totals.is_partial` |
| `itemCount` | number of foods |
| `isFavourite` | `false` on save; toggled from the Meal Journal or Favourites |
| `title` | user can rename (for example "Nasi Lemak"); default is the meal type ("Lunch") |
| `mealType` | `breakfast` / `lunch` / `dinner` / `snack`, set from the time saved (5-11 breakfast, 11-15 lunch, 18-22 dinner, otherwise snack); editable on Meal Detail. Used by the Home filter |

### `meals/{mealID}/foodItems/{itemID}`

`source` (`detected` or `manual`), `foodKey`, `displayName`, `confidenceScore` (null for manual), `portionMethod`, `grams`, `portionLabel` (the text under the name, for example "About 200 g"), `isEstimate`, `calories`, `protein`, `carbohydrates`, `fat`, `fibre`, `nutritionRef`

Changes from the FYP1 ER diagram: `portionSize`, `estimatedVolume` and `densityFactor` are dropped (Plate Method removed); `portionMethod`, `isEstimate`, `foodKey`, `isPartial`, `photoStatus`, `isFavourite` and the macro totals are added.

## 8. Decisions

1. **Upload path (1 Dec).** The app sends the image straight to `/analyze`. Discarded scans are never stored.
2. **Token check (1 Dec).** Backend verification off for now. Turn on before the demo with an `AUTH_REQUIRED` flag and a service-account key kept out of git; no app change needed.
3. **Rice band (1 Dec).** Rice is snapped to 100/200/300/400 g and shown as an estimate. Confirm with the supervisor.
4. **Method name (1 Dec).** `ps_ref_band` replaces `atlas_band`.
5. **Photo storage (1 Dec).** Firebase Storage requires the Blaze plan, so meals are saved **without photos** for now: `imageURL: null`, `photoStatus: "not_stored"`, `EXPO_PUBLIC_STORAGE_ENABLED=false`. The upload function is kept as a placeholder so switching on later is a flag plus one function body.
6. **Tabs (1 Dec).** Home, Favourites, Scan (centre), Settings. **Chat is hidden** for now (route kept, not shown in the tab bar).
7. **Extra meal fields (1 Dec).** Macro totals, `itemCount`, `isFavourite` and `photoStatus` are stored on each meal (section 7).
