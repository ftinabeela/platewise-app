import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnalyzeError, analyzeMeal } from '@/src/api/analyze';
import { prepareImage } from '@/src/lib/prepareImage';
import { useScan } from '@/src/state/ScanContext';
import { colors } from '@/src/theme';

export default function Scan() {
  const router = useRouter();
  const { setScan } = useScan();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);

  // ANDROID: block the hardware back button while a photo is being analysed.
  // (On iPhone the same protection is the swipe-back gesture, switched off via gestureEnabled below.)
  useEffect(() => {
    if (!busy) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [busy]);

  async function process(uri: string, width: number, height: number) {
    setBusy(true);
    try {
      const prepared = await prepareImage(uri, width, height);
      const response = await analyzeMeal(prepared.uri);
      setScan({ imageUri: prepared.uri, imageWidth: prepared.width, imageHeight: prepared.height, response });
      router.replace('/results');
    } catch (e) {
      const message = e instanceof AnalyzeError ? e.message : 'Could not analyse this photo. Please try again.';
      Alert.alert('Analysis failed', message);
      setBusy(false);
    }
  }

  async function takePhoto() {
    if (!cameraReady || busy) return;
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.8 });
    if (photo) await process(photo.uri, photo.width, photo.height);
  }

  async function pickFromGallery() {
    if (busy) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];
    await process(asset.uri, asset.width, asset.height);
  }

  // --- Permission states -------------------------------------------------
  if (!permission) return <View style={styles.dark} />; // still checking

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permission}>
        <Text style={styles.permTitle}>Camera access needed</Text>
        <Text style={styles.permText}>PlateWise uses the camera to photograph your meal.</Text>

        {permission.canAskAgain ? (
          <Pressable style={styles.primary} onPress={requestPermission}>
            <Text style={styles.primaryText}>Allow camera</Text>
          </Pressable>
        ) : (
          // iPhone never shows the system prompt a second time after "Don't Allow", and Android stops
          // after a "don't ask again". In both cases the user must switch it on in Settings.
          <Pressable style={styles.primary} onPress={() => Linking.openSettings()}>
            <Text style={styles.primaryText}>Open Settings</Text>
          </Pressable>
        )}

        <Pressable onPress={pickFromGallery}>
          <Text style={styles.link}>Choose a photo from your gallery instead</Text>
        </Pressable>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Cancel</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // --- Camera ------------------------------------------------------------
  return (
    <View style={styles.dark}>
      <Stack.Screen options={{ gestureEnabled: !busy }} />
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        onCameraReady={() => setCameraReady(true)}
      />

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.topRow}>
          <Pressable style={styles.roundBtn} onPress={() => router.back()} disabled={busy}>
            <Text style={styles.roundBtnText}>✕</Text>
          </Pressable>
        </View>

        <View style={styles.hintWrap} pointerEvents="none">
          <View style={styles.frame} />
          <Text style={styles.hint}>Keep the whole meal in view</Text>
        </View>

        <View style={styles.bottomRow}>
          <Pressable style={styles.sideBtn} onPress={pickFromGallery} disabled={busy}>
            <Text style={styles.sideBtnText}>Gallery</Text>
          </Pressable>
          <Pressable
            style={[styles.shutter, (!cameraReady || busy) && { opacity: 0.5 }]}
            onPress={takePhoto}
            disabled={!cameraReady || busy}
          />
          <View style={styles.sideBtn} />
        </View>
      </SafeAreaView>

      {busy && (
        <View style={styles.busy}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.busyText}>Analysing your meal…</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dark: { flex: 1, backgroundColor: '#000' },
  overlay: { flex: 1, justifyContent: 'space-between' },
  topRow: { flexDirection: 'row', padding: 16 },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(201,223,198,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundBtnText: { fontSize: 18, color: colors.dark },
  hintWrap: { alignItems: 'center', gap: 12 },
  frame: {
    width: '78%',
    aspectRatio: 1,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  hint: { color: '#fff', fontSize: 15, fontWeight: '500' },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingBottom: 24,
  },
  sideBtn: { width: 72, alignItems: 'center' },
  sideBtnText: { color: '#fff', fontSize: 15 },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 4,
    borderColor: colors.accent,
  },
  busy: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  busyText: { color: '#fff', fontSize: 16 },
  permission: { flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: 'center', gap: 14 },
  permTitle: { fontSize: 22, fontWeight: '700', color: colors.dark },
  permText: { fontSize: 16, color: colors.muted },
  primary: { backgroundColor: colors.dark, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { color: colors.dark, textAlign: 'center', paddingVertical: 6 },
});
