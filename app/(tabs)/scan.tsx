// Scanner. This pull request only makes it work: full-height camera, a working shutter,
// and the state typo fixed. The Figma design, gallery, zoom slider, permission states and
// sending the photo to analyzeMeal come in feat/scan.

import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, radius } from '@/src/theme';

export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [cameraReady, setCameraReady] = useState(false);
  const [lastPhotoUri, setLastPhotoUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  // Permission not yet determined
  if (!permission) {
    return <View style={styles.container} />;
  }

  // Permission not granted yet: ask for it
  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>PlateWise needs camera access to scan your meals.</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const toggleFacing = () => {
    setFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  };

  const takePicture = async () => {
    if (!cameraRef.current || !cameraReady || isCapturing) return;

    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({ quality: 1 });
      if (photo?.uri) {
        setLastPhotoUri(photo.uri);
        // feat/scan: prepare the image and send it to analyzeMeal (src/api/analyze.ts).
      }
    } catch (error) {
      console.error('Failed to capture photo:', error);
      Alert.alert('Error', "Couldn't take the picture. Try again.");
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        onCameraReady={() => setCameraReady(true)}
      />

      {/* Overlays sit beside the camera, not inside it */}
      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.navigate('/')} hitSlop={12}>
            <Ionicons name="arrow-back" size={22} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Scanner</Text>
          <TouchableOpacity onPress={toggleFacing} hitSlop={12}>
            <Ionicons name="camera-reverse-outline" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.bottomBar}>
          <View style={styles.thumbSlot}>
            {lastPhotoUri ? <Image source={{ uri: lastPhotoUri }} style={styles.thumb} /> : null}
          </View>
          <Pressable
            style={[styles.shutter, (isCapturing || !cameraReady) && styles.shutterBusy]}
            onPress={takePicture}
            disabled={isCapturing || !cameraReady}
            accessibilityLabel="Take photo"
          >
            <View style={styles.shutterInner} />
          </Pressable>
          <View style={styles.thumbSlot} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  topTitle: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    color: colors.white,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
    // keep the shutter above the floating tab bar
    paddingBottom: 110,
  },
  thumbSlot: {
    width: 48,
    height: 48,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: colors.white,
  },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterBusy: {
    opacity: 0.5,
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.white,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: colors.cream,
  },
  permissionText: {
    fontFamily: fonts.regular,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: colors.text,
  },
  permissionButton: {
    backgroundColor: colors.darkButton,
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: radius.pill,
  },
  permissionButtonText: {
    fontFamily: fonts.semibold,
    color: colors.white,
  },
});
