// Seeds the Firestore `foods` collection from data/foods_seed.json.
//
// Usage (from the backend folder):
//   node scripts/seed_foods.mjs            -> dry run, prints what would be written
//   node scripts/seed_foods.mjs --write    -> writes to Firestore
//
// --write needs the Admin SDK and a service-account key kept OUT of git:
//   npm install firebase-admin
//   set GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\serviceAccount.json   (Windows cmd)
//   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccount.json" (PowerShell)
//
// Why Admin SDK: the foods collection is read-only for users, so the app cannot seed it.
// Document ID = food_key. Re-running is safe: it overwrites the same documents.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const foods = JSON.parse(readFileSync(join(here, "..", "data", "foods_seed.json"), "utf8"));
const write = process.argv.includes("--write");

// Fields stored in Firestore (API contract v0.2, section 7). Extra fields are kept
// for traceability and ignored by the app.
const FIELDS = [
  "displayName", "caloriesPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
  "fibrePer100g", "standardServingG", "source", "preparation",
  "sgfoodidId", "matchQuality", "placeholder",
];

const docs = Object.entries(foods).map(([key, f]) => {
  const d = {};
  for (const k of FIELDS) d[k] = f[k] ?? null;
  return [key, d];
});

// Basic checks before anything is written.
const bad = docs.filter(([k, d]) =>
  !/^[a-z0-9_]+$/.test(k) || !d.displayName ||
  ["caloriesPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g"].some((n) => typeof d[n] !== "number"));
if (bad.length) {
  console.error("Invalid rows:", bad.map(([k]) => k).join(", "));
  process.exit(1);
}

if (!write) {
  console.log(`Dry run: ${docs.length} foods would be written to foods/{food_key}`);
  for (const [k, d] of docs.slice(0, 5)) console.log(` ${k}: ${d.displayName}, ${d.caloriesPer100g} kcal/100g`);
  console.log(" ... run with --write to upload.");
  process.exit(0);
}

const { initializeApp, applicationDefault } = await import("firebase-admin/app");
const { getFirestore } = await import("firebase-admin/firestore");
initializeApp({ credential: applicationDefault() });
const db = getFirestore();

for (let i = 0; i < docs.length; i += 400) {
  const batch = db.batch();
  for (const [key, d] of docs.slice(i, i + 400)) batch.set(db.collection("foods").doc(key), d);
  await batch.commit();
}
console.log(`Wrote ${docs.length} documents to foods/.`);
