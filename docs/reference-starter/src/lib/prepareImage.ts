// Resizes the photo to a 1280 px long edge and re-saves it as JPEG (API contract v0.1).
//
// Re-encoding also means iPhone HEIC photos reach the backend as JPEG, and it should apply the
// photo's rotation tag so Android photos are not sideways. Test both on a real phone:
// take one portrait and one landscape photo on each and confirm the boxes line up.

import * as ImageManipulator from 'expo-image-manipulator';
import { SaveFormat } from 'expo-image-manipulator';

import { IMAGE_LONG_EDGE, JPEG_QUALITY } from '@/src/config';

export interface PreparedImage {
  uri: string;
  width: number;
  height: number;
}

export async function prepareImage(uri: string, width: number, height: number): Promise<PreparedImage> {
  const context = ImageManipulator.manipulate(uri);

  if (Math.max(width, height) > IMAGE_LONG_EDGE) {
    // Give only the longer side; the other side keeps the aspect ratio.
    context.resize(width >= height ? { width: IMAGE_LONG_EDGE, height: null } : { width: null, height: IMAGE_LONG_EDGE });
  }

  const rendered = await context.renderAsync();
  const result = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });

  // Use the size of the saved file (not the camera's reported size) for placing boxes.
  return { uri: result.uri, width: result.width, height: result.height };
}
