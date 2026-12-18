// Custom foods: a food the user types because it is not in our list.
// Rules (Dina, 18-19 Dec, see "PlateWise UI Changes 18 Dec"): a custom food is ONE food component
// (a side, topping or sauce), never a whole meal. It joins the meal without calories or a portion.

import type { FoodRecord, ScanItem } from '@/src/types/app';

export const CUSTOM_NAME_MAX = 40;

/** Lower case, no punctuation, single spaces. Used to count how often the same food is requested. */
export function normalizeFoodName(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function titleCase(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

const MEAL_WORDS = new Set(['with', 'and', 'dan', 'set', 'meal', 'combo', 'platter', 'buffet']);

export const ONE_FOOD_MESSAGE = 'Add one food at a time. Custom foods are single components, not a whole meal.';

/** Soft check: one food, about 40 characters. Blocks entries that look like several foods or a whole meal. */
export function validateCustomName(raw: string): { ok: true; name: string } | { ok: false; message: string } {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  const normal = normalizeFoodName(trimmed);
  if (normal.length < 2) return { ok: false, message: 'Type the name of the food.' };
  if (trimmed.length > CUSTOM_NAME_MAX) return { ok: false, message: `Keep the name under ${CUSTOM_NAME_MAX} characters.` };
  if (/[+&,;/|]/.test(trimmed)) return { ok: false, message: ONE_FOOD_MESSAGE };
  const words = normal.split(' ');
  if (words.length > 4 || words.some((w) => MEAL_WORDS.has(w))) return { ok: false, message: ONE_FOOD_MESSAGE };
  return { ok: true, name: titleCase(trimmed) };
}

/** Malay names people type, mapped to words in our food names. */
const ALIASES: Record<string, string[]> = {
  timun: ['cucumber'],
  telur: ['egg'],
  ayam: ['chicken'],
  ikan: ['fish'],
  bilis: ['anchovies', 'anchovy'],
  nasi: ['rice'],
  kacang: ['peanut', 'peanuts', 'bean', 'beans'],
  udang: ['prawn', 'prawns', 'shrimp'],
  sotong: ['squid', 'sotong'],
  daging: ['beef', 'meat'],
  tahu: ['tofu'],
  tauhu: ['tofu'],
  bendi: ['okra'],
  cili: ['chilli', 'chili'],
  bawang: ['onion'],
  kicap: ['soy'],
  sayur: ['vegetable', 'vegetables'],
  kangkung: ['kangkung'],
  tempe: ['tempeh'],
};

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/**
 * Known foods that look like what the user typed (a Malay name, a typo, a part of the name), so a
 * food we already have is not added as a custom one. Up to three.
 */
export function similarFoods(foods: FoodRecord[], query: string): FoodRecord[] {
  const tokens = normalizeFoodName(query)
    .split(' ')
    .filter((t) => t.length >= 3);
  if (tokens.length === 0) return [];
  const wanted = new Set<string>();
  for (const t of tokens) {
    wanted.add(t);
    for (const a of ALIASES[t] ?? []) wanted.add(a);
  }
  const scored: { food: FoodRecord; score: number }[] = [];
  for (const food of foods) {
    const words = normalizeFoodName(food.displayName).split(' ');
    let score = 0;
    for (const w of wanted) {
      for (const fw of words) {
        if (fw === w) score += 3;
        else if (w.length >= 4 && (fw.startsWith(w) || w.startsWith(fw)) && fw.length >= 4) score += 2;
        else if (w.length >= 5 && fw.length >= 5 && editDistanceAtMostOne(w, fw)) score += 1;
      }
    }
    if (score > 0) scored.push({ food, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, 3).map((s) => s.food);
}

/** The row for a custom food: no portion, no nutrition, so the meal total stays partial. */
export function customItem(name: string, itemId: string): ScanItem {
  return {
    item_id: itemId,
    source: 'custom',
    food_key: `custom_${normalizeFoodName(name).replace(/\s+/g, '_')}`,
    display_name: name,
    confidence: null,
    bbox: null,
    portion: { method: 'unavailable', grams: null, count: null, label: 'No calories yet', is_estimate: true, source: null },
    nutrition: null,
    nutrition_ref: 'custom',
    size: null,
  };
}
