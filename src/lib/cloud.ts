// Cloud copy of the user's meals in Firestore (contract section 7), so meals survive a reinstall
// and show on every phone. Everything here is best-effort: the app keeps working from the local
// copy (DataContext + AsyncStorage) if Firestore is unreachable or the security rules are not published.
//
//   meals/{mealID}                 userID, imageURL (thumbnail data URI or null), photoStatus, mealDate, totals...
//   meals/{mealID}/foodItems/{id}  one document per food in the meal

import { collection, deleteDoc, doc, getDocs, query, Timestamp, where, writeBatch } from 'firebase/firestore';

import { db } from '@/firebaseConfig';
import type { Meal, MealFoodItem } from '@/src/types/app';

type MealDoc = Omit<Meal, 'id' | 'foodItems' | 'mealDate'> & { mealDate: Timestamp };

function mealFields(meal: Meal): MealDoc {
  const { id: _id, foodItems: _items, mealDate, sampleImage: _sample, ...rest } = meal;
  return { ...rest, mealDate: Timestamp.fromMillis(mealDate) };
}

/** Writes the meal and all its foods in one atomic batch (the rules check the owner with getAfter). */
export async function saveMealToCloud(meal: Meal): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'meals', meal.id), mealFields(meal));
  for (const item of meal.foodItems) {
    batch.set(doc(db, 'meals', meal.id, 'foodItems', item.itemID), item);
  }
  await batch.commit();
}

/** Title, meal type, favourite flag, photo... (not the foods). */
export async function updateMealInCloud(meal: Meal): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'meals', meal.id), mealFields(meal));
  await batch.commit();
}

export async function deleteMealFromCloud(uid: string, mealId: string): Promise<void> {
  const items = await getDocs(collection(db, 'meals', mealId, 'foodItems'));
  const batch = writeBatch(db);
  items.forEach((d) => batch.delete(d.ref));
  await batch.commit();
  await deleteDoc(doc(db, 'meals', mealId));
  void uid;
}

/** All of this user's meals, newest first. Throws if Firestore cannot be read. */
export async function loadMealsFromCloud(uid: string): Promise<Meal[]> {
  const snap = await getDocs(query(collection(db, 'meals'), where('userID', '==', uid)));
  const meals = await Promise.all(
    snap.docs.map(async (d) => {
      const data = d.data() as MealDoc;
      const itemsSnap = await getDocs(collection(db, 'meals', d.id, 'foodItems'));
      const foodItems = itemsSnap.docs.map((i) => i.data() as MealFoodItem);
      const meal: Meal = { ...data, id: d.id, mealDate: data.mealDate.toMillis(), foodItems };
      return meal;
    }),
  );
  return meals.sort((a, b) => b.mealDate - a.mealDate);
}
