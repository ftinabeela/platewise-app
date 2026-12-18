// screen/scan-result (Figma 131:161), its pulled-up list (148:668) and No Food Found (131:348).
// Boxes come from the bbox fractions; a dashed white box marks confidence below 0.50.
// The bin removes a food and the totals recalculate. Save Meal → Home (history replaced).

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Animated, BackHandler, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddFoodSheet } from '@/components/AddFoodSheet';
import { Button } from '@/components/ui/Button';
import { CircleButton } from '@/components/ui/Controls';
import { FoodRow, MacroLegend } from '@/components/ui/Nutrition';
import { useAuth } from '@/context/AuthContext';
import { LOW_CONFIDENCE, STORAGE_ENABLED } from '@/src/config';
import { Icon } from '@/src/icons/Icon';
import { formatEnergy, MEAL_TYPE_LABEL, mealTypeFor } from '@/src/lib/format';
import { bboxToStyle, coverRect } from '@/src/lib/layout';
import { buildMeal, newId } from '@/src/lib/meals';
import { uploadMealPhoto } from '@/src/lib/photoStorage';
import { useLayout } from '@/src/lib/responsive';
import { makeThumbnailDataUri } from '@/src/lib/thumbnail';
import { useData } from '@/src/state/DataContext';
import { useScan } from '@/src/state/ScanContext';
import { colors, fonts, radius, shadow } from '@/src/theme';

export default function ScanResult() {
  const insets = useSafeAreaInsets();
  const { width, height } = useLayout();
  const { user } = useAuth();
  const { settings, addMeal } = useData();
  const { scan, totals, addFood, removeItem, clearScan } = useScan();
  const [addOpen, setAddOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  // Meal name, editable before saving. Empty = the meal type ("Lunch"), as before.
  const [mealName, setMealName] = useState('');
  const [defaultName] = useState(() => MEAL_TYPE_LABEL[mealTypeFor(Date.now())]);

  const photoH = Math.round(height * (470 / 874));
  const collapsedTop = Math.max(photoH - 60, insets.top + 220);
  const expandedTop = insets.top + 90;
  const [sheetTop] = useState(() => new Animated.Value(collapsedTop));
  const [dragStart] = useState(() => ({ current: collapsedTop }));

  const unit = settings.energyUnit;
  const items = scan?.items ?? [];
  const noFood = scan != null && scan.response.items.length === 0 && items.length === 0;

  useEffect(() => {
    Animated.spring(sheetTop, { toValue: expanded ? expandedTop : collapsedTop, useNativeDriver: false, bounciness: 0, speed: 16 }).start();
  }, [expanded, expandedTop, collapsedTop, sheetTop]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          sheetTop.stopAnimation((v) => {
            dragStart.current = v;
          });
        },
        onPanResponderMove: (_e, g) => {
          sheetTop.setValue(Math.min(collapsedTop, Math.max(expandedTop, dragStart.current + g.dy)));
        },
        onPanResponderRelease: (_e, g) => {
          const end = dragStart.current + g.dy;
          const goUp = g.vy < -0.3 || (g.vy <= 0.3 && end < (collapsedTop + expandedTop) / 2);
          setExpanded(goUp);
          Animated.spring(sheetTop, { toValue: goUp ? expandedTop : collapsedTop, useNativeDriver: false, bounciness: 0 }).start();
        },
      }),
    [sheetTop, dragStart, collapsedTop, expandedTop],
  );

  const discard = (to: 'scan' | 'home') => {
    const go = () => {
      clearScan();
      if (router.canDismiss()) router.dismissAll();
      router.navigate(to === 'scan' ? '/scan' : '/');
    };
    if (items.length === 0 || noFood) return go();
    Alert.alert('Discard this scan?', 'The result is not saved yet.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: go },
    ]);
  };

  // Android back = same as the back arrow.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      discard('scan');
      return true;
    });
    return () => sub.remove();
  });

  const save = async () => {
    if (!scan || !totals || !user || items.length === 0 || saving) return;
    setSaving(true);
    const now = Date.now();
    const type = mealTypeFor(now);
    const mealId = newId('meal');
    // Full photo to Firebase Storage when it is on; a small thumbnail inside the meal if not, or if the upload fails.
    let imageURL: string | null = null;
    if (settings.savePhotos) {
      if (STORAGE_ENABLED) imageURL = await uploadMealPhoto(user.uid, mealId, scan.imageUri);
      if (!imageURL) imageURL = await makeThumbnailDataUri(scan.imageUri, scan.imageWidth, scan.imageHeight);
    }
    const imageAspect = scan.imageHeight > 0 ? scan.imageWidth / scan.imageHeight : null;
    addMeal(buildMeal({ id: mealId, uid: user.uid, items, totals, mealDate: now, mealType: type, title: mealName.trim() || MEAL_TYPE_LABEL[type], imageURL, imageAspect }));
    clearScan();
    if (router.canDismiss()) router.dismissAll();
    router.navigate('/');
  };

  if (!scan || !totals) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.muted}>No scan to show.</Text>
        <Button label="Go to Scanner" onPress={() => router.replace('/scan')} style={{ marginTop: 16, width: 220 }} />
      </View>
    );
  }

  const rect = coverRect(scan.imageWidth, scan.imageHeight, width, noFood ? height : photoH);
  const countedText = `${totals.items_counted} of ${totals.items_total} foods counted · all portions estimated`;

  return (
    <View style={styles.screen}>
      {/* Photo with detection boxes */}
      <View style={{ height: noFood ? height : photoH, overflow: 'hidden' }}>
        <Image source={{ uri: scan.imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="Your meal photo" />
        {settings.showBoxes && !noFood
          ? items.map((it) => {
              if (!it.bbox) return null;
              const low = settings.checkLowConfidence && it.confidence != null && it.confidence < LOW_CONFIDENCE;
              const pct = Math.round((it.confidence ?? 0) * 100);
              const short = it.display_name.split(' ').slice(-1)[0];
              return (
                <View key={it.item_id} style={[styles.box, bboxToStyle(it.bbox, rect), low ? styles.boxLow : styles.boxOk]} pointerEvents="none">
                  <View style={[styles.boxLabel, low ? styles.boxLabelLow : styles.boxLabelOk]}>
                    <Text style={styles.boxText} numberOfLines={1}>
                      {low ? `${short}? ${pct}%` : `${short} ${pct}%`}
                    </Text>
                  </View>
                </View>
              );
            })
          : null}
        <LinearGradient colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)']} style={[StyleSheet.absoluteFill, { height: 160 }]} pointerEvents="none" />
      </View>

      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 20) - 3 }]}>
        <CircleButton icon="arrowLeft" onPress={() => discard('scan')} label="Back to Scanner" />
        <Text style={styles.title}>Food Details</Text>
        <CircleButton icon="closeX" onPress={() => discard('home')} label="Close" />
      </View>

      {noFood ? (
        <View style={[styles.emptyPanel, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          <View style={styles.emptyIcon}>
            <Icon name="tabScan" width={43} height={39} />
          </View>
          <Text style={styles.emptyTitle}>No Food Found</Text>
          <Text style={styles.emptyText}>PlateWise could not find a food it knows in this photo.</Text>
          <Text style={styles.tips}>
            {'•  Keep the whole plate in view\n•  Use good lighting and avoid shadows\n•  Take the photo from above'}
          </Text>
          <Button label="Retake Photo" onPress={() => discard('scan')} style={{ alignSelf: 'stretch', marginTop: 8 }} />
          <Button label="Add Food Manually" variant="secondary" onPress={() => setAddOpen(true)} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
        <Animated.View style={[styles.sheet, { top: sheetTop }]}>
          <View {...pan.panHandlers}>
            <Pressable onPress={() => setExpanded((e) => !e)} accessibilityRole="button" accessibilityLabel={expanded ? 'Show the photo' : 'Show the full list'} style={styles.handleHit}>
              <View style={styles.handle} />
            </Pressable>
            <View style={styles.headRow}>
              <Pressable onPress={() => setExpanded((e) => !e)}>
                <Text style={styles.yourMeal} accessibilityRole="header">
                  Your Meal
                </Text>
              </Pressable>
              <MacroLegend />
            </View>
            <Text style={styles.found}>
              {items.length} {items.length === 1 ? 'food' : 'foods'} found{expanded ? ' · pull down to see the photo' : ''}
            </Text>
            <View style={styles.nameField}>
              <Text style={styles.nameLabel}>Meal name</Text>
              <TextInput
                value={mealName}
                onChangeText={setMealName}
                placeholder={defaultName}
                placeholderTextColor={colors.muted}
                maxLength={40}
                returnKeyType="done"
                autoCapitalize="words"
                // Lift the list so the keyboard does not cover the field.
                onFocus={() => setExpanded(true)}
                style={styles.nameInput}
                accessibilityLabel="Meal name"
                accessibilityHint={`Leave empty to use ${defaultName}`}
              />
              <Text style={styles.pencil}>✎</Text>
            </View>
            <Pressable onPress={() => setExpanded((e) => !e)} style={[styles.totalCard, shadow(4)]} accessibilityRole="button">
              <View style={{ flex: 1 }}>
                <Text style={styles.totalText}>
                  {totals.is_partial ? 'Partial total' : 'Total'}
                  {'  '}
                  {formatEnergy(totals.calories, unit)}
                </Text>
                <Text style={styles.totalNote}>{countedText}</Text>
              </View>
              <View style={styles.totalIcon}>
                <Icon name="dropGoldSm" size={18} />
              </View>
            </Pressable>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 18, paddingTop: 16, paddingBottom: 120 + insets.bottom }}>
            {items.length === 0 ? (
              <Text style={styles.muted}>All foods removed. Tap Add missing food to add one.</Text>
            ) : (
              items.map((it) => (
                <FoodRow key={it.item_id} item={it} energyUnit={unit} flagLowConfidence={settings.checkLowConfidence} onDelete={() => removeItem(it.item_id)} photo={{ uri: scan.imageUri, aspect: scan.imageWidth / scan.imageHeight }} />
              ))
            )}
            <Text style={styles.footnote}>Tap the bin to remove a food. Tap Add missing food if something is not listed.</Text>
          </ScrollView>
        </Animated.View>
      )}

      {!noFood ? (
        <LinearGradient
          colors={['rgba(237,238,201,0)', colors.cream]}
          locations={[0, 0.35]}
          style={[styles.buttons, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}
          pointerEvents="box-none"
        >
          <Button label="+ Add missing food" variant="secondary" onPress={() => setAddOpen(true)} style={{ flex: 1 }} />
          <Button label="Save Meal" onPress={save} loading={saving} disabled={items.length === 0} style={{ flex: 1 }} />
        </LinearGradient>
      ) : null}

      <AddFoodSheet visible={addOpen} onClose={() => setAddOpen(false)} onAdd={addFood} energyUnit={unit} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  title: { fontFamily: fonts.semibold, fontSize: 20, color: colors.white, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 4 },
  box: { position: 'absolute', borderRadius: 8, borderWidth: 2.5 },
  boxOk: { borderColor: colors.gold },
  boxLow: { borderColor: colors.white, borderStyle: 'dashed' },
  boxLabel: { position: 'absolute', top: -22, left: -2.5, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, maxWidth: 160 },
  boxLabelOk: { backgroundColor: colors.gold },
  boxLabelLow: { backgroundColor: 'rgba(255,255,255,0.85)' },
  boxText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.black },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.creamPanel,
    borderTopLeftRadius: radius.panel,
    borderTopRightRadius: radius.panel,
    paddingHorizontal: 24,
    ...shadow(4),
  },
  handleHit: { paddingVertical: 12, alignItems: 'center' },
  handle: { width: 121, height: 5, borderRadius: 90, backgroundColor: colors.black, alignSelf: 'center' },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  yourMeal: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
  found: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginTop: 4 },
  nameField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.sage,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    minHeight: 46,
    marginTop: 10,
  },
  nameLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.label },
  nameInput: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.black, paddingVertical: 10 },
  pencil: { fontFamily: fonts.medium, fontSize: 16, color: colors.muted },
  totalCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E5E5DA', borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 9, marginTop: 10 },
  totalText: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  totalNote: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, marginTop: 4 },
  totalIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  footnote: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  buttons: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 14, paddingHorizontal: 24, paddingTop: 40 },
  emptyPanel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.creamPanel,
    borderTopLeftRadius: radius.panel,
    borderTopRightRadius: radius.panel,
    paddingHorizontal: 24,
    paddingTop: 12,
    alignItems: 'center',
    gap: 10,
  },
  emptyIcon: { width: 94, height: 94, borderRadius: 47, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.black, marginTop: 8 },
  emptyText: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, textAlign: 'center' },
  tips: { fontFamily: fonts.medium, fontSize: 12, color: colors.black, lineHeight: 16, marginVertical: 6 },
});
