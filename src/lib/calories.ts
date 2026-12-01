// Daily calorie target (docs/app-plan.md, "Calorie target"; proposal, confirm with supervisor).
// Mifflin-St Jeor BMR x 1.2 (light activity). If the target weight is below the current weight,
// subtract 500 kcal, but never go below 1,200 kcal.

export type Gender = 'female' | 'male';

export interface BodyDetails {
  gender?: Gender | null;
  age?: number | null;
  height?: number | null;
  currentWeight?: number | null;
  targetWeight?: number | null;
}

export const DEFAULT_TARGET_CALORIES = 2000;
export const MIN_TARGET_CALORIES = 1200;

/** Returns null when a detail is missing, so screens can show the default instead. */
export function calcTargetCalories(d: BodyDetails): number | null {
  const { gender, age, height, currentWeight } = d;
  if (!gender || !age || !height || !currentWeight) return null;
  const base = 10 * currentWeight + 6.25 * height - 5 * age;
  const bmr = gender === 'male' ? base + 5 : base - 161;
  let target = bmr * 1.2;
  if (d.targetWeight && d.targetWeight < currentWeight) target -= 500;
  return Math.max(MIN_TARGET_CALORIES, Math.round(target));
}
