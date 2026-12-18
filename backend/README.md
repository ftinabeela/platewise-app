# PlateWise backend (FastAPI)

Implements `docs/api-contract.md` v0.2: `GET /health` and `POST /analyze`. By default it runs a mock detector (three canned fixtures, the same for every photo); see "Real detection" below to run the trained model. The data files in `data/` are the real ones from the dataset and nutrition work (81 classes).

## Run it

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows   (macOS/Linux: source .venv/bin/activate)
pip install -r requirements-dev.txt
pytest                            # logic + HTTP tests
python -m app.data_check          # checks the two data files agree with each other
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Open http://localhost:8000/docs to try it. Point the app at it with `EXPO_PUBLIC_API_URL`:

| App runs on | URL |
|---|---|
| Real phone (Expo Go), same Wi-Fi | `http://<laptop LAN IP>:8000` |
| Android emulator | `http://10.0.2.2:8000` |
| iOS simulator | `http://localhost:8000` |

Allow port 8000 through the laptop firewall for a real phone.

## Settings (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `DETECTOR` | `mock` | `mock` or `yolo` |
| `WEIGHTS_PATH` | `weights/best.pt` | YOLO weights. Missing file means `/analyze` answers 503 `model_unavailable` |
| `MODEL_VERSION` | `mock-0.1` | Returned in `/health` and `/analyze` |
| `MOCK_SCENARIO` | `rice_and_egg` | `rice_and_egg`, `partial` or `empty`. A request header `X-Mock-Scenario` overrides it |
| `FOODS_SOURCE` | `local` | `local` reads `data/foods_seed.json`; `firestore` reads the `foods` collection |
| `AUTH_REQUIRED` | `false` | Decision 2. Needs `firebase-admin` and `GOOGLE_APPLICATION_CREDENTIALS` |

## How a photo becomes numbers

1. `detector.py` returns boxes: `food_key`, confidence, box as fractions of the image.
2. Boxes under 0.25 confidence are dropped (contract).
3. `portion.py` turns each food into grams using `data/portion_rules.json` (Singapore Food Atlas):
   - `count`: boxes of the same food are merged; grams = count x unit weight (eggs, fishballs, bananas).
   - `ps_ref_band`: the share of the image the box covers picks one of the atlas's reference portions (rice 100/200/300/400 g), using the `area_range` of that rule.
   - `standard_serving`: one reference serving per box (grilled salmon 87 g).
   - `unavailable`: no atlas portion. Grams and nutrition are `null`, the total becomes "Partial", warnings list it. Never zeros.
4. `analyze.py` multiplies grams by the per-100 g values in `data/foods_seed.json` (SG FoodID), rounds half up to 1 decimal, sums the totals and sets the warnings.

## Data files

Both are keyed by `food_key` = YOLO class name = Firestore `foods/{food_key}`. Never rename a key once used.

- `data/foods_seed.json`: nutrition per 100 g (64 foods). Extra fields (`sgfoodidId`, `matchQuality`, `model_tier`, `placeholder`) are kept for traceability.
- `data/portion_rules.json`: one rule per trained class (81). Only 12 give a portion; the other 69 are `unavailable`. 17 classes have a rule but no nutrition row (`clear_soup`, `meatball`, `chili_sauce` by decision, plus generic ones such as `sauce` and `vegetable`).
- `python -m app.data_check` refuses a portion rule that lacks a source, a nutrition row or any nutrient value, and checks that the area ranges cover 0 to 1 with no gaps.

When Fatin updates either file, run `python -m app.data_check` and `pytest`. The tests that read real values (for example rice at 200 g = 260 kcal) will tell you if a value changed.

## Open items

1. **Calibrate `area_range`.** Every `ps_ref_band` rule has `area_range_calibrated: false`. Photograph 20 to 30 plates you weigh, see which band is picked, and adjust. The atlas paper validated people matching photos to plates, not an app, and found people underestimate large portions, so keep the "Estimated" badge.
2. **Rules marked `review: true`:** egg_tart (three sizes, defaulted to regular), sambal (tablespoon vs SG FoodID 31 g), noodle (thick noodle for all types), beef (lean sliced), fries (shoestring). Each has a `review_note`. Needs supervisor confirmation.
3. **Nutrition rows to recheck on the SG FoodID page:** `prawn` and `potato` (kJ converted to kcal), `chilli` (fibre 10.6 g next to 48 kcal), `milk` (per 100 ml), `fried_onion` (product label, not SG FoodID).
4. **Add a Food:** 57 of 64 foods have `standardServingG` null, so the app needs a rule for them (ask for grams, or hide them).
5. **Match the YOLO class names** in each retrained model to the keys in `portion_rules.json`.

## Load nutrition into Firestore

`scripts/seed_foods.mjs` (Node, Fatin's version) already worked: "Wrote 64 documents to foods/". `scripts/upload_foods.py` does the same from Python if you prefer.

## Not tested in the build environment

FastAPI and httpx were not installed there, so `tests/test_api.py` (HTTP behaviour, error codes) was skipped and `app/main.py` was only compile-checked. Run `pytest` on your machine first. Firestore, firebase auth and YOLO code paths were not run either.

Portion data: Ong et al., Development and validation of a photographic food atlas for portion size estimation in Singapore. Front. Nutr. 13:1930409 (2026), CC BY.

## Real detection (YOLO) - read this if scans show the wrong food

By default the backend starts with `DETECTOR=mock`, which returns the same canned foods for every photo. To detect what is
actually in the photo:

```powershell
cd backend
pip install -r requirements-yolo.txt
# put the trained model at backend\weights\best.pt  (download platewise_best.pt from the Platewise Drive folder)
.\run_yolo.ps1 -Port 8000        # checks the weights against the nutrition data, then starts the server
```

Then set `EXPO_PUBLIC_API_URL=http://<your laptop IPv4 from ipconfig>:8000` in the app's `.env` and restart Expo with `npx expo start -c`.
The app refuses to show results from the mock detector (it reports "demo detector"), so a wrong setup is obvious.
Quick check: open `http://localhost:8000/health` - `model_version` must read `platewise-yolov8s-v1`, not `mock-0.1`.
