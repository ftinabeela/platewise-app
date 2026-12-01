// Saves a confirmed meal. Firestore layout follows contract section 7.
//
// PHOTO STORAGE IS OFF (decision 5, 1 Dec 2026): Firebase Storage needs the Blaze plan.
// Until then meals are saved with imageURL: null and photoStatus: 'not_stored'.
// To turn photos on later: upgrade to Blaze, create the bucket, publish storage.rules,
// export `storage` from the Firebase setup file, set EXPO_PUBLIC_STORAGE_ENABLED=true,
// and replace the placeholder body of uploadMealImage with the commented code.

import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
// import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { db } from '@/src/lib/firebase';
// import { storage } from '@/src/lib/firebase';
import type { Totals } from '@/src/types/api';
import type { ScanItem } from '@/src/types/app';

const STORAGE_ENABLED = process.env.EXPO_PUBLIC_STORAGE_ENABLED === 'true';

interface SaveMealInput {
  uid: string;
  imageUri: string;
  items: ScanItem[];
  totals: Totals;
}

/** PLACEHOLDER until Blaze. Returns null so the meal is saved without a photo. */
async function uploadMealImage(uid: string, mealId: string, imageUri: string): Promise<string | null> {
  if (!STORAGE_ENABLED) return null;
  // When Storage is enabled, use:
  // const blob = await (await fetch(imageUri)).blob();
  // const imageRef = ref(storage, `meals/${uid}/${mealId}.jpg`);
  // await uploadBytes(imageRef, blob, { contentType: 'image/jpeg' });
  // return getDownloadURL(imageRef);
  void uid; void mealId; void imageUri;
  return null;
}

/** Returns the new meal ID. */
export async function saveMeal({ uid, imageUri, items, totals }: SaveMealInput): Promise<string> {
  const mealRef = doc(collection(db, 'meals'));
  const imageURL = await uploadMealImage(uid, mealRef.id, imageUri);

  const batch = writeBatch(db);

  batch.set(mealRef, {
    userID: uid,
    imageURL, // null while photo storage is off; the UI shows a placeholder image
    photoStatus: imageURL ? 'stored' : 'not_stored',
    isFavourite: false,
    mealDate: serverTimestamp(),
    totalCalories: totals.calories,
    // Macro totals are stored on the meal too so the charts (roadmap step 8) need one read, not many.
    totalProtein: totals.protein_g,
    totalCarbs: totals.carbs_g,
    totalFat: totals.fat_g,
    totalFibre: totals.fibre_g,
    isPartial: totals.is_partial,
    itemCount: items.length,
  });

  for (const item of items) {
    // Firestore rejects undefined, so use null for "no value".
    batch.set(doc(mealRef, 'foodItems', item.item_id), {
      source: item.source,
      foodKey: item.food_key,
      displayName: item.display_name,
      confidenceScore: item.confidence,
      portionMethod: item.portion.method,
      grams: item.portion.grams,
      isEstimate: item.portion.is_estimate,
      calories: item.nutrition?.calories ?? null,
      protein: item.nutrition?.protein_g ?? null,
      carbohydrates: item.nutrition?.carbs_g ?? null,
      fat: item.nutrition?.fat_g ?? null,
      fibre: item.nutrition?.fibre_g ?? null,
      nutritionRef: item.nutrition_ref,
    });
  }

  await batch.commit();
  return mealRef.id;
}
