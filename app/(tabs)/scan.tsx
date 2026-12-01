// tab/scan (Figma 144:531) and its Analysing state (131:383).
// Capture or pick from the gallery → prepare the image → analyzeMeal (mock or backend) →
// Scan Result. The scan frame is a guide only: the whole photo is sent, so the boxes stay
// relative to the full image.

import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ZoomWheel, zoomToCamera } from '@/components/ZoomWheel';
import { Button } from '@/components/ui/Button';
import { CircleButton } from '@/components/ui/Controls';
import { AnalyzeError, analyzeMeal } from '@/src/api/analyze';
import { IMAGES } from '@/src/data/images';
import { Icon } from '@/src/icons/Icon';
import { prepareImage } from '@/src/lib/prepareImage';
import { useLayout } from '@/src/lib/responsive';
import { useData } from '@/src/state/DataContext';
import { useScan } from '@/src/state/ScanContext';
import { colors, fonts, goldGradient, radius } from '@/src/theme';

export default function Scan() {
  const insets = useSafeAreaInsets();
  const { width, height } = useLayout();
  const [permission, requestPermission] = useCameraPermissions();
  const { settings } = useData();
  const { startScan } = useScan();

  const [focused, setFocused] = useState(false);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [zoom, setZoom] = useState(1);
  const [ready, setReady] = useState(false);
  const [lastPhoto, setLastPhoto] = useState<string | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Only run the camera while this tab is on screen.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        setReady(false);
      };
    }, []),
  );

  // Back (Android) does nothing while analysing.
  useEffect(() => {
    if (!analysing) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [analysing]);

  const leave = () => router.navigate('/');

  const analyse = async (uri: string, w: number, h: number) => {
    setLastPhoto(uri);
    setAnalysing(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const prepared = await prepareImage(uri, w, h);
      const response = await analyzeMeal(prepared.uri, { scenario: settings.mockScenario, signal: controller.signal });
      if (controller.signal.aborted) return;
      startScan({ imageUri: prepared.uri, imageWidth: prepared.width, imageHeight: prepared.height, response });
      router.push('/scan-result');
    } catch (e) {
      if (controller.signal.aborted || (e instanceof AnalyzeError && e.code === 'cancelled')) return;
      const message = e instanceof AnalyzeError ? e.message : 'The photo could not be analysed. Please try again.';
      Alert.alert('Could not analyse the meal', message);
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setAnalysing(false);
    }
  };

  const capture = async () => {
    if (!cameraRef.current || !ready || analysing) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      if (photo?.uri) await analyse(photo.uri, photo.width, photo.height);
    } catch (e) {
      console.error('Failed to capture photo:', e);
      Alert.alert('Camera error', "Couldn't take the picture. Try again.");
    }
  };

  const pickFromGallery = async () => {
    if (analysing) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    const asset = result.canceled ? null : result.assets[0];
    if (asset) await analyse(asset.uri, asset.width, asset.height);
  };

  const cancel = () => {
    abortRef.current?.abort();
    setAnalysing(false);
  };

  const panelHeight = 261 + Math.max(0, insets.bottom - 20);
  const frameSize = Math.min(width - 2, height - panelHeight - insets.top - 150, 400);

  // Camera permission states.
  let cameraArea: React.ReactNode;
  if (!permission) {
    cameraArea = <View style={StyleSheet.absoluteFill} />;
  } else if (!permission.granted) {
    cameraArea = (
      <View style={[StyleSheet.absoluteFill, styles.permission, { paddingBottom: panelHeight }]}>
        <Icon name="tabScan" width={52} height={47} />
        <Text style={styles.permissionTitle}>Camera access needed</Text>
        <Text style={styles.permissionText}>PlateWise uses the camera to photograph your meal. You can also pick a photo from your gallery below.</Text>
        {permission.canAskAgain ? (
          <Button label="Allow camera" onPress={requestPermission} style={{ alignSelf: 'stretch' }} />
        ) : (
          <Button label="Open Settings" onPress={() => Linking.openSettings()} style={{ alignSelf: 'stretch' }} />
        )}
      </View>
    );
  } else {
    cameraArea = focused ? (
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        zoom={zoomToCamera(zoom)}
        onCameraReady={() => setReady(true)}
        onMountError={(e) => Alert.alert('Camera error', e.message)}
      />
    ) : (
      <View style={StyleSheet.absoluteFill} />
    );
  }

  const granted = permission?.granted;

  return (
    <View style={styles.screen}>
      {cameraArea}

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 20) - 3 }]}>
        <CircleButton icon="arrowLeft" onPress={leave} label="Back to Home" />
        <Text style={[styles.title, !granted && { color: colors.black }]}>Scanner</Text>
        <CircleButton icon="closeX" onPress={leave} label="Close scanner" />
      </View>

      {/* Scan frame (guide only) */}
      {granted ? (
        <View style={[styles.frameArea, { bottom: panelHeight - 40 }]} pointerEvents="none">
          <Icon name="scanCorners" size={frameSize} />
          {!analysing ? (
            <View style={styles.hint}>
              <Text style={styles.hintText}>Keep your whole meal inside the frame</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Analysing state */}
      {analysing ? (
        <View style={[StyleSheet.absoluteFill, styles.analysing]} accessibilityViewIsModal>
          <View style={[styles.analysingBox, { bottom: panelHeight + 8 }]}>
            <LinearGradient colors={['#E1E3A2', '#F1F2C9', '#D9D98F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.analysingPill}>
              <ActivityIndicator color={colors.muted} />
              <Text style={styles.analysingText} accessibilityLiveRegion="polite">
                Analysing your meal…
              </Text>
            </LinearGradient>
            <Pressable onPress={cancel} hitSlop={12} accessibilityRole="button">
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* PW/Camera Controls */}
      <View style={[styles.panel, { height: panelHeight }, analysing && styles.panelBusy]}>
        <ZoomWheel value={zoom} onChange={setZoom} width={Math.min(width - 96, 320)} disabled={analysing || !granted} />
        <View style={styles.controls}>
          <Pressable onPress={pickFromGallery} disabled={analysing} style={styles.gallery} accessibilityRole="button" accessibilityLabel="Pick a photo from your gallery">
            <Image source={lastPhoto ? { uri: lastPhoto } : IMAGES.galleryThumb} style={styles.galleryImg} contentFit="cover" />
          </Pressable>
          <Pressable
            onPress={capture}
            disabled={!granted || !ready || analysing}
            style={({ pressed }) => [styles.capture, (!granted || !ready) && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.96 }] }]}
            accessibilityRole="button"
            accessibilityLabel="Take photo"
          >
            <Icon name="captureRing" size={111} style={StyleSheet.absoluteFill} />
            <Icon name="buttonCapture" size={105} />
          </Pressable>
          <Pressable
            onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
            disabled={analysing || !granted}
            accessibilityRole="button"
            accessibilityLabel={facing === 'back' ? 'Switch to front camera' : 'Switch to back camera'}
          >
            <LinearGradient colors={goldGradient} start={{ x: 0.2, y: 0.1 }} end={{ x: 0.8, y: 0.9 }} style={styles.flip}>
              <Icon name="iconFlip" size={20} />
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1C1C1C' },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  title: { fontFamily: fonts.semibold, fontSize: 20, color: colors.white, textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 4 },
  frameArea: { position: 'absolute', top: 100, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', gap: 4 },
  hint: { backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  hintText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  permission: { backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 12 },
  permissionTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  permissionText: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, textAlign: 'center', marginBottom: 8 },
  analysing: { backgroundColor: 'rgba(0,0,0,0.35)' },
  analysingBox: { position: 'absolute', left: 50, right: 50, alignItems: 'center', gap: 12 },
  analysingPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52, borderRadius: radius.pill * 2, alignSelf: 'stretch' },
  analysingText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  cancel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(191, 216, 189, 0.97)',
    borderTopLeftRadius: radius.panel,
    borderTopRightRadius: radius.panel,
    paddingTop: 24,
  },
  panelBusy: { backgroundColor: 'rgba(130, 150, 125, 0.97)' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 50, marginTop: 4, maxWidth: 500, width: '100%', alignSelf: 'center' },
  gallery: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: colors.white, overflow: 'hidden' },
  galleryImg: { width: '100%', height: '100%' },
  capture: { width: 111, height: 111, alignItems: 'center', justifyContent: 'center' },
  flip: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
