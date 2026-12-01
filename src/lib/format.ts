// Text formatting shared by the screens: dates, numbers and units.
// Values are stored in kg and kcal; these helpers convert only for display.

import type { MealType } from '@/src/types/app';

export const KJ_PER_KCAL = 4.184;
export const LB_PER_KG = 2.20462;

export type EnergyUnit = 'kcal' | 'kJ';
export type WeightUnit = 'kg' | 'lb';

const thousands = (n: number) => n.toLocaleString('en-US');

/** "389 kcal" or "1,628 kJ". */
export function formatEnergy(kcal: number, unit: EnergyUnit = 'kcal'): string {
  const v = unit === 'kJ' ? kcal * KJ_PER_KCAL : kcal;
  return `${thousands(Math.round(v))} ${unit}`;
}

export function energyValue(kcal: number, unit: EnergyUnit = 'kcal'): number {
  return Math.round(unit === 'kJ' ? kcal * KJ_PER_KCAL : kcal);
}

export function weightValue(kg: number, unit: WeightUnit = 'kg'): number {
  const v = unit === 'lb' ? kg * LB_PER_KG : kg;
  return Math.round(v * 10) / 10;
}

/** "40 kg", "40.5 kg" or "89.3 lb". */
export function formatWeight(kg: number, unit: WeightUnit = 'kg'): string {
  const v = weightValue(kg, unit);
  return `${Number.isInteger(v) ? v : v.toFixed(1)} ${unit}`;
}

export const grams = (g: number | null | undefined) => (g == null ? '–' : `${g.toFixed(1)}g`);

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function daysAgo(ms: number, now = Date.now()): number {
  return Math.round((startOfDay(new Date(now)) - startOfDay(new Date(ms))) / 86_400_000);
}

/** "Today", "Yesterday", "3 days ago", or a date. */
export function relativeDay(ms: number, now = Date.now()): string {
  const n = daysAgo(ms, now);
  if (n <= 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n < 7) return `${n} days ago`;
  return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** "8:00 AM" from "08:00". */
export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return formatTime(d.getTime());
}

/** "8:00" from "08:00" (compact, for the Settings row). */
export const shortClock = (hhmm: string) => hhmm.replace(/^0/, '');

export const MEAL_TYPE_LABEL: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

/** Meal type from the time the meal is saved (docs/figma-map.md, meals.mealType). */
export function mealTypeFor(ms: number): MealType {
  const h = new Date(ms).getHours();
  if (h >= 5 && h < 11) return 'breakfast';
  if (h >= 11 && h < 15) return 'lunch';
  if (h >= 18 && h < 22) return 'dinner';
  return 'snack';
}

/** "Today, 1:15 PM · Lunch". */
export function mealDateLine(ms: number, type: MealType): string {
  return `${relativeDay(ms)}, ${formatTime(ms)} · ${MEAL_TYPE_LABEL[type]}`;
}

export const capitalise = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
