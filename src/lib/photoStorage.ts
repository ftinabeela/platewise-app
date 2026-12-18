// Meal photos in Firebase Storage (needs the Blaze plan and the rules in docs/reference-starter/storage.rules).
// Path: meals/{uid}/{mealId}.jpg. The download URL is saved in the meal's `imageURL`.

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

/**
 * Reads a local file as a Blob. React Native cannot build a Blob from bytes
 * ("Creating blobs from 'ArrayBuffer' and 'ArrayBufferView' are not supported"),
 * which is what Firebase does when it is given a Uint8Array. A Blob that React
 * Native made itself, from the file URI, is accepted.
 */
function readFileAsBlob(uri: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response as Blob);
    xhr.onerror = () => reject(new Error('Could not read the photo file'));
    xhr.responseType = 'blob';
    xhr.open('GET', uri, true);
    xhr.send(null);
  });
}

/** Uploads the scanned photo and returns its download URL, or null if the upload failed. */
export async function uploadMealPhoto(uid: string, mealId: string, imageUri: string): Promise<string | null> {
  try {
    const blob = await readFileAsBlob(imageUri);
    const fileRef = ref(storage, `meals/${uid}/${mealId}.jpg`);
    await withTimeout(uploadBytes(fileRef, blob, { contentType: 'image/jpeg' }), UPLOAD_TIMEOUT_MS);
    return await getDownloadURL(fileRef);
  } catch (e) {
    console.warn('Could not upload the meal photo to Firebase Storage:', e);
    return null;
  }
}
