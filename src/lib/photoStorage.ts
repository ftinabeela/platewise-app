// Meal photos in Firebase Storage (needs the Blaze plan and the rules in docs/reference-starter/storage.rules).
// Path: meals/{uid}/{mealId}.jpg. The download URL is saved in the meal's `imageURL`.

import { File as FsFile } from 'expo-file-system';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { storage } from '@/firebaseConfig';

const UPLOAD_TIMEOUT_MS = 20_000;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Upload took longer than ${ms / 1000} s`)), ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}

/** Uploads the scanned photo and returns its download URL, or null if the upload failed. */
export async function uploadMealPhoto(uid: string, mealId: string, imageUri: string): Promise<string | null> {
  try {
    const bytes = await new FsFile(imageUri).bytes();
    const fileRef = ref(storage, `meals/${uid}/${mealId}.jpg`);
    await withTimeout(uploadBytes(fileRef, bytes, { contentType: 'image/jpeg' }), UPLOAD_TIMEOUT_MS);
    return await getDownloadURL(fileRef);
  } catch (e) {
    console.warn('Could not upload the meal photo to Firebase Storage:', e);
    return null;
  }
}
