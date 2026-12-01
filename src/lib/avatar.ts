// Profile picture: pick or take a photo, crop it square, shrink it and keep a copy in the
// app's own folder (the picker's copy can be cleared by the system).
// Stored on this phone only: uploading it needs Firebase Storage, which needs the Blaze plan
// (decision 5). When Storage is on, upload this file and save its URL on users/{uid}.

import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type AvatarSource = 'library' | 'camera';

/** Returns the saved file's URI, or null if the user cancelled or said no to access. */
export async function chooseAvatar(uid: string, source: AvatarSource): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 };
  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('camera-denied');
    result = await ImagePicker.launchCameraAsync({ ...options, cameraType: ImagePicker.CameraType.front });
  } else {
    result = await ImagePicker.launchImageLibraryAsync(options);
  }
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;

  // 400 px is plenty for a 100 px circle on a 3x screen.
  const ctx = ImageManipulator.manipulate(asset.uri);
  ctx.resize(asset.width >= asset.height ? { width: 400, height: null } : { width: null, height: 400 });
  const saved = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });

  const dir = new Directory(Paths.document, 'avatars');
  if (!dir.exists) dir.create({ intermediates: true });
  // A new name each time, so the image cache never shows the old picture.
  const dest = new File(dir, `${uid}-${Date.now()}.jpg`);
  new File(saved.uri).copySync(dest);
  return dest.uri;
}

/** Deletes an earlier picture file; never throws. */
export function deleteAvatarFile(uri: string | null | undefined) {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Already gone.
  }
}
