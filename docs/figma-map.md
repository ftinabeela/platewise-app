# PlateWise Figma Prototype Map

Last updated: 1 Dec 2026. This file **replaces the "Figma map" table in `app-plan.md`**.

File: https://www.figma.com/design/3mKTsmxnIUV2eHbBgwe14p/PlateWise
Page: **"New screens (Claude)"**. Page 1 is the untouched original and is reference only.
Prototype: the flow "PlateWise prototype" starts at `screen/landing`. Open it in Present mode to tap through the app. 27 screens, 202 links, none broken (checked 1 Dec 2026).

Under every screen there is a yellow **dev note** (route, reached from, data, states, notes). Below all rows is the **Flow map**; every arrow on it is a real prototype link.

Layer names are readable (for example `Card/Daily calories`, `Bar/Thu/Carbs`, `Button/Capture`, `Search field`), so `get_design_context` output maps cleanly to components.

Each screen is 402 × 874 (iPhone 17). Frame names follow the route. Use `get_design_context` with the node ID for exact spacing.

## Shared components (Components board, top of the page)

| Component | Use in code |
|---|---|
| `PW/Header` | Tab screen header, placed **62 px from the top** (clear of the Dynamic Island). "PlateWise" title **18 px Bold**, bell (opens notifications, red unread dot), avatar (opens Profile). **No hamburger menu.** Screen titles on other screens are 20 px and sit at the same height. |
| `PW/Tab Bar` (variants `Active=Home / Favourites / Analytics / Settings`) | Custom tab bar: Home, Favourites, Scan (raised gold centre button), **Analytics (replaces Chat)**, Settings. Active tab gets an olive dot `#838626`. Analytics icon: lucide `chart-column`. |
| `PW/Button/Primary`, `PW/Button/Secondary` | Dark pill (black 66%) and olive tint pill (`#B0B32D` at 22%), 21 px radius |
| `PW/Input` | Label + sage field (`#BFD8BD`, 15 px radius) |
| `PW/Badge/Estimated`, `PW/Badge/Check` | "Estimated" on every portion; "Check this" when confidence < 0.50 |
| `PW/Macro Chip` | Carbs (salad icon), Fat (drop), Protein (cube) |
| `PW/Food Row` | One food: photo, name, "grams \| kcal", status badge + portion label, three macro chips |
| `PW/Settings Row` | Icon, label, optional value, chevron |
| `PW/Settings Toggle Row`, `PW/Toggle` | Settings row with an on/off switch |
| `PW/Radio` | Sort options in the filter sheet |
| `PW/Scan Card` | Home carousel card: round meal photo, name, "kcal · when", Carbs / Fat / Protein % with icons. Tap → Meal Detail |
| `PW/Icon Button/Delete` | Red bin button (lucide `trash-2`) at the right edge of each food on Scan Result and the expanded list |
| `PW/Notification Item` | Notification row: meal record (drop icon), reminder (bell), tip (salad) |
| `PW/Macro Legend` (variants `Style=Icons`, `Style=Colour key`) | Explains the macro icons: **Carbs = salad, Fat = drop, Protein = cube**. **Show it on every screen that shows nutrition numbers**: Home (above the carousel), Scan Result and expanded list (beside "Your Meal"), Meal Detail (on the date line), Analytics (bottom of the Nutrition card, `Colour key` variant with chart colours Carbs `#4BC142`, Fat `#D2A34B`, Protein `#4345BE`). |
| `PW/Scan Frame` | Bracket guide in the middle of the camera view, with the hint "Keep your whole meal inside the frame" under it (hidden while analysing). **Guide only**: the full photo is sent to `/analyze`, not a crop, so `bbox` stays relative to the full image. |
| `PW/Camera Controls` | Bottom panel of the camera: **zoom wheel** above the shutter (value under the centre tick, **default 1x**, drag for 1x to 5x, maps to expo-camera `zoom` 0 to 1); **left** last-photo thumbnail, opens the phone's photo library (`expo-image-picker`); **centre** capture; **right** flip between back (default) and front camera. |

## Screens

### 1 · Getting started

| Frame | Node | Route | Reached from | Data | Notes |
|---|---|---|---|---|---|
| `screen/landing` | 130:119 | `app/landing.tsx` | App start when logged out | — | Get Started → Sign Up; "I already have an account" → Log In |
| `screen/login` | 130:160 | `app/login.tsx` | Landing, Sign Up, Forgot Password | Auth `signInWithEmailAndPassword` | Success → Home (replace history). Forgot password? → Forgot Password |
| `screen/signup` | 130:198 | `app/signup.tsx` | Landing, Log In | Auth `createUserWithEmailAndPassword`; `users/{uid}.username, email` | Success → Profile Setup |
| `screen/forgot-password` | 145:376 | `app/forgot-password.tsx` | Log In | Auth `sendPasswordResetEmail` | Always say "If an account exists, we sent a link" |
| `screen/profile-setup` | 130:238 | `app/profile-setup.tsx` | Sign Up (first login only) | `users/{uid}`: gender, age, height, currentWeight, targetWeight, targetCalories | Target recalculates live (formula in app-plan.md). Continue / Skip → Home |

### 2 · Tabs, header pop-ups and profile

| Frame | Node | Route | Reached from | Data | Notes |
|---|---|---|---|---|---|
| `tab/home` | 144:295 | `app/(tabs)/index.tsx` | Tab bar, after login | username; latest meals | Based on Page 1 "iPhone 17 - 1". **Last Scans is a horizontal carousel of the latest 5 meals** (`PW/Scan Card`, snap to card, 5 pager dots). **Icon legend above the carousel: Carbs = salad, Fat = drop, Protein = cube.** Filter → filter sheet. See all → Journal. Card → Meal Detail. Search filters saved meals by title |
| `sheet/home-filter` | 145:406 | Bottom sheet on Home | Filter button | local state; **`meals.mealType`** (new) | Sort: Newest first, Oldest first, A to Z, Z to A. Meal type chips: All, Breakfast, Lunch, Dinner, Snack. Reset / Apply |
| `overlay/notifications` | 145:537 | Panel dropping from the top | Header bell on any tab | **`users/{uid}/notifications`** (new): type, title, body, createdAt, read | Groups Today / Yesterday. Meal record → Meal Detail. "Notification settings" → Settings. Reminders use `expo-notifications` |
| `tab/favourites` | 132:251 | `app/(tabs)/favorite.tsx` | Tab bar | meals where `isFavourite == true` | Card → Meal Detail. Heart toggles `isFavourite` |
| `tab/analytics` | 144:396 | `app/(tabs)/analytics.tsx` (replaces chat) | Tab bar | weights, targetCalories, this week's meal totals | Copy of Page 1 "iPhone 17 - 4". Example tooltip fixed to Carbs 54 / Protein 23 / Fat 23 %. Colour-key legend at the bottom of the Nutrition card. Update → Update Weight. Daily Calories › → Journal. Screen scrolls, tab bar fixed |
| `sheet/update-weight` | 145:695 | Bottom sheet on Analytics | Either Update button | `currentWeight` or `targetWeight` | Current / Target tabs (preselect the one tapped), − / + and slider. Save recalculates targetCalories |
| `tab/settings` | 147:541 | `app/(tabs)/profile.tsx` (settings icon) | Tab bar, notifications | **`users/{uid}/settings`** (new) | See Settings below. Screen scrolls, header and tab bar fixed |
| `sheet/calorie-target` | 179:1132 | Bottom sheet on Settings | Daily calorie target row | `targetCalories`, `targetMode` | Auto / Manual. In Auto the value is read-only and +/− are disabled. Manual: +/− by 50 kcal |
| `sheet/macro-targets` | 179:1326 | Bottom sheet on Settings | Macro targets row | `macroTargets` (%) | Carbs / Fat / Protein sliders with the legend icons, 5% steps; Save only when total = 100% |
| `sheet/reminder-times` | 179:1530 | Bottom sheet on Settings | Reminder times row | `reminderTimes` | Breakfast, Lunch, Snack, Dinner: time pill (native picker) + on/off toggle |
| `sheet/units` | 179:1736 | Bottom sheet on Settings | Weight or Energy row | `weightUnit`, `energyUnit` | Radio groups: kg / lb, kcal / kJ. Store in kg and kcal; convert for display only |
| `screen/about-estimates` | 179:1929 | `app/about-estimates.tsx` | How PlateWise estimates row | static | Three steps (find foods, estimate portion, work out nutrients), "estimates, not medical advice" card, sources. Scrolls |
| `screen/change-password` | 179:1964 | `app/change-password.tsx` | Change password row | Auth `reauthenticateWithCredential` + `updatePassword` | Current / new / confirm. "Forgot your current password?" → Forgot Password |
| `screen/profile` | 147:728 | `app/profile.tsx` | Header avatar (any tab), Settings profile card | `users/{uid}` | Edit name, gender, age, height, current and target weight. Email read-only. Save recalculates targetCalories |

#### Settings contents

| Section | Row | Control | Stored as |
|---|---|---|---|
| (top) | Profile card | → Profile | — |
| Goals | Daily calorie target | value "Auto · 1,938 kcal" › **sheet/calorie-target** | `targetCalories`, `targetMode: auto/manual` |
| Goals | Macro targets | value "50 / 25 / 25 %" › **sheet/macro-targets** | `macroTargets` |
| Reminders | Meal reminders | **toggle** | `reminders` |
| Reminders | Reminder times | value "8:00 · 12:30 · 19:30" › **sheet/reminder-times** | `reminderTimes` |
| Reminders | Daily tips | **toggle** | `dailyTips` |
| Scanning | Show detection boxes | **toggle** | `showBoxes` |
| Scanning | Check low-confidence foods | **toggle** | `checkLowConfidence` |
| Scanning | Save meal photos · Coming soon | **toggle, disabled** | `savePhotos` (needs Blaze, decision 5) |
| Units | Weight | value "kg" › **sheet/units** | `weightUnit` |
| Units | Energy | value "kcal" › **sheet/units** | `energyUnit` |
| Data & privacy | Export meal history | value "CSV" › opens the system share sheet with a CSV (no screen) | — |
| About | How PlateWise estimates | › **screen/about-estimates** | — |
| About | App version | "1.0 · FYP prototype" | — |
| Account | Change password | › **screen/change-password** | Auth |
| Account | Log out | red text → Landing | Auth `signOut` |

### 3 · Scan, result and saved meals

| Frame | Node | Route | Reached from | Data | Notes |
|---|---|---|---|---|---|
| `tab/scan` | 144:531 | `app/(tabs)/scan.tsx` | Centre tab button | expo-camera (`CameraView` `facing`, `zoom`), expo-image-picker | Based on Page 1 "iPhone 17 - 2", same look, now built from `PW/Scan Frame` + `PW/Camera Controls`. Capture or gallery → Analysing. Flip and zoom change the live preview only |
| `tab/scan · analysing` | 131:383 | Busy state of scan | Capture | `POST /analyze` (or mock) | Same components dimmed, frame hint hidden, "Analysing your meal…" pill + Cancel. Back gesture blocked. Prototype auto-advances after 1.5 s |
| `screen/scan-result` | 131:161 | `app/scan-result.tsx` | Analysing | AnalyzeResponse v0.2 | Boxes from `bbox` fractions; dashed white box if confidence < 0.50. Bin button at the right of each food (same as expanded). **Icon legend (Carbs · Fat · Protein) right-aligned beside the "Your Meal" heading**, same as Home. "Partial total" card. Tap title or total → expanded. **Save Meal → Home** (replace history). + Add missing food → Add a Food |
| `screen/scan-result · expanded` | 148:668 | Same screen, sheet pulled up | Pull up on Scan Result | same | Based on Page 1 "iPhone 17 - 5". Same legend beside "Your Meal". **Bin button at the right edge of each food removes it** and totals recalculate. Save Meal → Home |
| `modal/add-food` | 131:285 | Modal | Add missing food, No Food Found | `foods` search by displayName | + adds a manual item with `standardServingG` and closes |
| `screen/scan-result · empty` | 131:348 | Empty state | `warnings` has `no_food_detected` | — | Retake → Scan. Add Food Manually → Add a Food |
| `screen/journal` | 144:590 | `app/journal.tsx` | Home See all, Analytics | meals, newest first | Based on Page 1 "iPhone 17 - 6". "Photo not saved" placeholder card when `imageURL` is null |
| `screen/meal-detail` | 148:799 | `app/meal/[id].tsx` | Journal, Favourites, Home, Notifications | `meals/{id}` + foodItems | Photo placeholder, editable title, macro legend on the date line, heart = favourite, Log Again (copy with new date), Delete Meal |

### Not carried over from Page 1

- "iPhone 17 - 7": duplicate of Home; "iPhone 17 - 1" was kept.
- "iPhone 17 - 3" (Food Details half sheet): replaced by `screen/scan-result`, which adds boxes, badges and partial total.
- Hamburger menu and chat icon: removed everywhere.

## Flow map

Back arrows and close buttons return to the previous screen and are not drawn. The tab bar and header work from every tab.

```mermaid
flowchart LR
  Landing -->|Get Started| SignUp[Sign Up]
  Landing -->|I already have an account| LogIn[Log In]
  LogIn -->|Forgot password?| Forgot[Forgot Password]
  Forgot -->|Send link| LogIn
  SignUp -->|Create Account| Setup[Profile Setup]
  Setup -->|Continue / Skip| Home
  LogIn -->|Log In| Home

  subgraph Tabs
    Home
    Favourites
    Analytics
    Settings
  end
  Home -->|Tab bar| Favourites
  Home -->|Tab bar| Analytics
  Home -->|Tab bar| Settings
  Home -->|Filter| Filter[Filter & Sort sheet]
  Home -->|See all| Journal[Meal Journal]
  Home -->|Last scan card| Detail[Meal Detail]
  Home -->|Bell, any tab| Notif[Notifications]
  Home -->|Avatar, any tab| Profile
  Notif -->|Meal record| Detail
  Notif -->|Notification settings| Settings
  Favourites -->|Tap meal| Detail
  Analytics -->|Update| Weight[Update Weight sheet]
  Analytics -->|Daily Calories| Journal
  Settings -->|Profile card| Profile
  Settings -->|Log out| Landing
  Settings -->|Row| Calorie[Calorie Target sheet]
  Settings -->|Row| Macro[Macro Targets sheet]
  Settings -->|Row| Remind[Reminder Times sheet]
  Settings -->|Weight / Energy row| Units[Units sheet]
  Settings -->|Row| About[How PlateWise Estimates]
  Settings -->|Row| Pwd[Change Password]
  Pwd -->|Forgot link| Forgot

  Home -->|Scan button, any tab| Camera
  Camera -->|Capture / Gallery| Analysing
  Analysing -->|Result| Result[Scan Result]
  Analysing -->|No food| Empty[No Food Found]
  Result -->|Pull up| Expanded[Expanded list]
  Result -->|Add missing food| AddFood[Add a Food]
  Expanded -->|Add missing food| AddFood
  Empty -->|Add Food Manually| AddFood
  Empty -->|Retake| Camera
  Result -->|Save Meal| Home
  Expanded -->|Save Meal| Home
  Journal -->|Tap meal| Detail
  Detail -->|Log Again / Delete| Journal
```

## Proposed contract additions (add to `api-contract.md` when coding these screens)

- `meals.mealType`: `breakfast | lunch | dinner | snack`, set from the time saved, editable on Meal Detail. Needed for the filter.
- `users/{uid}/notifications/{id}`: `type` (`meal | reminder | tip`), `title`, `body`, `mealId` (optional), `createdAt`, `read`.
- `users/{uid}/settings`: the fields in the Settings table above.
- `users/{uid}.targetMode` and `macroTargets`.

## Sample data used in the designs

Kept consistent across screens so the prototype reads as one user's day: user **Dina**, current weight 40 kg, target 55 kg, target 1,938 kcal. Nasi Lemak 389 kcal (Rice 260 + Egg 84 + Anchovies 45, Roasted Peanuts not counted). Rice & Egg 344 kcal. Nasi Campur 520 kcal. Nasi Kerabu 610 kcal. Carousel macro percentages add up to 100%.
