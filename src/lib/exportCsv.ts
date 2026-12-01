// Settings > Data & privacy > Export meal history: writes a CSV and opens the share sheet.

import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { MEAL_TYPE_LABEL } from '@/src/lib/format';
import type { Meal } from '@/src/types/app';

const cell = (v: string | number | boolean | null) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function mealsToCsv(meals: Meal[]): string {
  const header = [
    'date',
    'time',
    'meal_type',
    'title',
    'food',
    'grams',
    'calories_kcal',
    'carbs_g',
    'fat_g',
    'protein_g',
    'counted',
    'favourite',
  ];
  const rows = [header.join(',')];
  for (const m of [...meals].sort((a, b) => a.mealDate - b.mealDate)) {
    const d = new Date(m.mealDate);
    for (const f of m.foodItems) {
      rows.push(
        [
          d.toISOString().slice(0, 10),
          d.toTimeString().slice(0, 5),
          MEAL_TYPE_LABEL[m.mealType],
          m.title,
          f.displayName,
          f.grams,
          f.calories,
          f.carbohydrates,
          f.fat,
          f.protein,
          f.calories != null,
          m.isFavourite,
        ]
          .map(cell)
          .join(','),
      );
    }
  }
  return rows.join('\n');
}

/** Returns false if sharing is not available on this device. */
export async function shareMealsCsv(meals: Meal[]): Promise<boolean> {
  const file = new File(Paths.cache, `platewise-meals-${new Date().toISOString().slice(0, 10)}.csv`);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(mealsToCsv(meals));
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Export meal history', UTI: 'public.comma-separated-values-text' });
  return true;
}
