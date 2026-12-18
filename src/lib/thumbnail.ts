// Meal photos without Firebase Storage (which needs the paid Blaze plan).
// The photo is shrunk to a small JPEG and kept as a base64 data URI in the meal's `imageURL`.
// A 480 px thumbnail at quality 0.6 is roughly 25-50 KB, far below Firestore's 1 MB document limit,
// so it travels with the meal to Firestore and shows on every device the user signs in to.

import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { THUMB_LONG_EDGE, THUMB_QUALITY } from '@/src/config';

/** Returns "data:image/jpeg;base64,..." or null if the photo could not be processed. */
export async function makeThumbnailDataUri(uri: string, width: number, height: number): Promise<string | null> {
  try {
    const context = ImageManipulator.manipulate(uri);
    if (Math.max(width, height) > THUMB_LONG_EDGE) {
      context.resize(width >= height ? { width: THUMB_LONG_EDGE, height: null } : { width: null, height: THUMB_LONG_EDGE });
    }
    const rendered = await context.renderAsync();
    const result = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: THUMB_QUALITY, base64: true });
    return result.base64 ? `data:image/jpeg;base64,${result.base64}` : null;
  } catch (e) {
    console.warn('Could not make the meal thumbnail:', e);
    return null;
  }
}
