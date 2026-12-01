# PlateWise App Build Plan

Last updated: 1 Dec 2026. Read this with `docs/api-contract.md` before writing code.

## Goal

The user takes one photo of a Malaysian or Singaporean meal. The app shows each detected food with an estimated portion and its calories and nutrients, plus a meal total. The user only steps in to add a food the model missed. Meals are saved to a journal and can be favourited.

While the model trains, the app runs against mock results (`EXPO_PUBLIC_USE_MOCK=true`). Switching to the real backend must need no screen changes.

## Stack (already in the repo, keep it)

- Expo SDK 58 (React Native 0.88, React 19.3), Expo Router, TypeScript, React Compiler on. Upgraded from SDK 54 on 1 Dec so the app runs in the current Expo Go. Needs Node.js 22.13+ or 24.3+.
- Firebase JS SDK (Auth with AsyncStorage persistence, Firestore). **Not** React Native Firebase.
- `lucide-react-native` icons, the custom tab bar in `components/customTabBar.tsx`
- Read the Expo SDK 58 docs before writing code (see `AGENTS.md`)

## Rules for every change

1. One feature per branch and pull request (`feat/auth`, `feat/scan-result`...). Never commit straight to `main`.
2. The contract comes first. If a shape must change, update `docs/api-contract.md` in the same pull request.
3. **Do not change the existing Figma frames on Page 1.** New designs live on the page "New screens (Claude)".
4. Match Figma: Inter; sage `#BFD8BD`; cream `#EDEEC9`; light sage `#DDE7C7`; chip grey `#B3B6B3`; muted text `#786D6D`; green `#4CA356`; dark buttons black at 66%; cards 15 px corners; pills 21 px; bottom panels 60 px. Put these in one theme file and use it everywhere.
5. Before opening a pull request: `npx tsc --noEmit` and `npx expo lint` pass, and the checklist at the end of this file has been run on **both** an iPhone and an Android phone.
6. `docs/reference-starter/` is reference code to port, not to run. Add `"docs"` to the `exclude` list in `tsconfig.json` so it is not type-checked.

## Figma map

File: https://www.figma.com/design/3mKTsmxnIUV2eHbBgwe14p/PlateWise

| Screen | Route (proposed) | Figma frame |
|---|---|---|
| Landing | `app/landing.tsx` | New page → "Landing" (130:119) |
| Log In | `app/login.tsx` | New page → "Log In" (130:160) |
| Sign Up | `app/signup.tsx` | New page → "Sign Up" (130:198) |
| Profile Setup | `app/profile-setup.tsx` | New page → "Profile Setup" (130:238) |
| Home | `app/(tabs)/index.tsx` | Page 1 → "iPhone 17 - 1" (7:2) |
| Scanner | `app/(tabs)/scan.tsx` | Page 1 → "iPhone 17 - 2" (24:10) |
| Scanner, analysing | same screen, busy state | New page → "Scanner – Analysing (copy)" (131:383) |
| Scan Result | `app/scan-result.tsx` | New page → "Scan Result" (131:161); half-sheet look from Page 1 "iPhone 17 - 3" (26:179) |
| Scan Result, expanded list | same screen, sheet pulled up | Page 1 → "iPhone 17 - 5" (42:42) |
| No Food Found | same screen, empty state | New page → "Scan Result – No Food Found" (131:348) |
| Add a Food | modal from Scan Result | New page → "Add a Food" (131:285) |
| Meal Journal | `app/journal.tsx` (from "See all") | Page 1 → "iPhone 17 - 6" (60:118) |
| Favourites | `app/(tabs)/favorite.tsx` | New page → "Favourites" (132:251) |
| Profile dashboard | `app/dashboard.tsx` (avatar, top right) | Page 1 → "iPhone 17 - 4" (35:30) |
| Settings | `app/(tabs)/profile.tsx` (settings icon tab) | New page → "Settings" (132:320) |

Reusable pieces are Figma components on the new page: `PW/Button/Primary`, `PW/Button/Secondary`, `PW/Input`, `PW/Badge/Estimated`, `PW/Badge/Check`, `PW/Macro Chip`, `PW/Food Row`, `PW/Settings Row`. Build one React component for each.

Use the Figma MCP (`get_design_context` on the node IDs above) for exact spacing.

## Navigation

- Logged out: Landing → Log In / Sign Up → Profile Setup (first time only) → Home.
- Tabs: Home, Favourites, **Scan** (raised centre button), Settings. Chat stays in the code but is hidden from the tab bar (`href: null`).
- Scan → Analysing → Scan Result (or No Food Found) → Save → Meal Journal.
- Avatar (top right) → Profile dashboard. "See all" on Home → Meal Journal.

## Problems to fix first (found in the repo on 1 Dec)

1. `app/context/AuthContext.tsx` is inside `app/`, so Expo Router treats it as a screen. Move it to `context/AuthContext.tsx`.
2. `AuthContext` never sets `loading` to `false` when nobody is logged in. Set it in both branches.
3. There is no redirect for logged-out users. Add an auth gate in `app/_layout.tsx` (see `docs/reference-starter/app/_layout.tsx`).
4. `app/landing.tsx` and `app/signup.tsx` are empty, there is no `app/login.tsx`, and the root Stack lists an `index` screen that does not exist.
5. Scan screen: the outer `<View>` has no `flex: 1`, so the camera can render with zero height; capture is commented out; `setLastPhotoUri` vs `setLastPhotouri` typo.
6. `app.json` requests `android.permission.RECORD_AUDIO`. Remove it, and give the camera plugin a clear message: "PlateWise uses the camera to photograph your meal."
7. Home has a temporary "Go to Signup (test)" link. Remove once the auth flow works.
8. Firebase web config is committed. That is normal for Firebase web keys, but **Firestore rules must be published** (`docs/reference-starter/firestore.rules`) or anyone can read the data.

## Pull request order

| # | Branch | Scope | Done when |
|---|---|---|---|
| 1 | `fix/foundation` | Fixes 1 to 7, theme file, `docs` excluded in tsconfig, hide chat tab, port `src/config.ts`, `src/types/*`, `src/lib/nutrition.ts`, `src/lib/layout.ts`, `src/api/*` from the reference starter | App opens to Landing when logged out, Home when logged in, 4 tabs visible |
| 2 | `feat/auth` | Landing, Log In, Sign Up, Profile Setup; write `users/{uid}`; calculate `targetCalories` | New account reaches Home with a saved profile; reopening the app stays logged in |
| 3 | `feat/scan` | Scanner from Figma: capture, gallery, flip, zoom slider, permission states, Analysing state, image prep | Photo goes to `analyzeMeal` (mock) on both phones |
| 4 | `feat/scan-result` | Scan Result, boxes on photo, Food Row, Estimated / Check this badges, partial total, Add a Food modal, No Food Found | All three mock scenarios display correctly |
| 5 | `feat/save-meal` | Save meal with no photo (decision 5), seed `foods` with a few placeholder rows, publish rules | Saved meal appears in Firestore with `imageURL: null` |
| 6 | `feat/journal-favourites` | Meal Journal grid, favourite toggle, Favourites tab, "log again" | Favourite a meal and it appears in Favourites |
| 7 | `feat/home` | Home "Last Scans" carousel and search from saved meals | Shows the latest saved meals |
| 8 | `feat/dashboard-settings` | Profile dashboard (weights, daily calories, weekly macro chart) and Settings | Numbers match the saved meals for the week |
| 9 | `feat/real-backend` | Point `EXPO_PUBLIC_API_URL` at the FastAPI service, `USE_MOCK=false` | Real photo returns real detections |

## Calorie target (proposal, confirm with supervisor)

Mifflin-St Jeor BMR: men `10·kg + 6.25·cm − 5·age + 5`, women `10·kg + 6.25·cm − 5·age − 161`. Multiply by 1.2 (light activity). If target weight is below current weight, subtract 500 kcal, but never go below 1,200 kcal. Show the result on Profile Setup and let the user change it in Settings.

## Photo placeholder (decision 5)

- Saved meals have `imageURL: null`. Journal, Favourites and Home cards show a placeholder (sage background with the plate icon) when there is no photo.
- The photo stays on screen during the scan session, so Scan Result still shows it with boxes.
- To enable photos later: upgrade the Firebase project to Blaze, create the Storage bucket, publish `storage.rules`, export `storage` from the Firebase setup, set `EXPO_PUBLIC_STORAGE_ENABLED=true`, and use the commented upload code in `saveMeal.ts`.

## Test checklist (both phones, every pull request that touches the screen)

- [ ] Sign up, close the app fully, reopen: still logged in
- [ ] Camera: allow; deny then reopen: "Open Settings" appears
- [ ] Portrait and landscape photo: image upright, boxes sit on the foods
- [ ] Gallery photo works the same
- [ ] Back (Android) or swipe back (iPhone) during Analysing does nothing
- [ ] Add a food, remove a food: totals update; "Partial total" when needed
- [ ] Save: meal appears in Meal Journal with the placeholder image
- [ ] Keyboard never covers an input on Log In, Sign Up, Profile Setup
- [ ] Tab bar does not cover content on either phone

## Open items

- Supervisor: confirm rice bands and the calorie formula.
- Blaze plan: decide before the demo if photos are wanted in the journal.
- Real nutrition values: replace placeholder `foods` rows with SG FoodID entries.
- Chat tab: out of scope unless decided otherwise.
