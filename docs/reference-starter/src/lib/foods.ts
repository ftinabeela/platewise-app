// Reads the nutrition reference data (Firestore "foods" collection; document ID = food_key).

import { collection, getDocs } from 'firebase/firestore';

import { MOCK_FOODS } from '@/src/api/mockFixtures';
import { USE_MOCK } from '@/src/config';
import { db } from '@/src/lib/firebase';
import type { FoodRecord } from '@/src/types/app';

export async function fetchFoods(): Promise<FoodRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'foods'));
    const list = snap.docs.map((d) => ({ foodKey: d.id, ...(d.data() as Omit<FoodRecord, 'foodKey'>) }));
    if (list.length > 0) return list;
  } catch (e) {
    console.warn('Could not read foods from Firestore', e);
  }
  // Until the nutrition collection is seeded (roadmap step 5), mock mode uses placeholder foods.
  return USE_MOCK ? MOCK_FOODS : [];
}
