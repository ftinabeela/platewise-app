// screen/meal-detail (Figma 148:799). From Journal, Favourites, Home and Notifications.
// Photo placeholder (decision 5), editable title, meal type, heart = favourite,
// Log Again (copy with a new date) and Delete Meal.

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Controls';
import { PhotoPlaceholder } from '@/components/ui/Layout';
import { FoodRow, MacroLegend } from '@/components/ui/Nutrition';
import { SAMPLE_MEAL_IMAGES } from '@/src/data/images';
import { Icon } from '@/src/icons/Icon';
import { formatEnergy, MEAL_TYPE_LABEL, mealDateLine } from '@/src/lib/format';
import { notCountedNote, toScanItem } from '@/src/lib/meals';
import { useLayout } from '@/src/lib/responsive';
import { useData } from '@/src/state/DataContext';
import type { MealType } from '@/src/types/app';
import { colors, fonts, radius, shadow } from '@/src/theme';

const TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function MealDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { height } = useLayout();
  const { getMeal, updateMeal, deleteMeal, toggleFavourite, logAgain, settings } = useData();
  const meal = getMeal(id);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(meal?.title ?? '');
  const [typesOpen, setTypesOpen] = useState(false);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/journal'));

  if (!meal) {
    return (
      <View style={[styles.screen, { alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
        <Text style={styles.note}>This meal was deleted.</Text>
        <Button label="Open Meal Journal" onPress={() => router.replace('/journal')} style={{ marginTop: 16, alignSelf: 'stretch' }} />
      </View>
    );
  }

  const unit = settings.energyUnit;
  const photo = meal.imageURL ? { uri: meal.imageURL } : meal.sampleImage ? SAMPLE_MEAL_IMAGES[meal.sampleImage] : null;
  const photoH = Math.min(300, height * 0.34);

  const saveTitle = () => {
    const t = title.trim();
    if (t && t !== meal.title) updateMeal(meal.id, { title: t });
    else setTitle(meal.title);
    setEditing(false);
  };

  const pickType = () => setTypesOpen((o) => !o);

  const remove = () =>
    Alert.alert('Delete this meal?', `${meal.title} is removed from your journal. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          back();
          setTimeout(() => deleteMeal(meal.id), 250);
        },
      },
    ]);

  const again = () => {
    const newId = logAgain(meal.id);
    if (newId) {
      Alert.alert('Logged again', `${meal.title} was added to today's journal.`);
      router.replace('/journal');
    }
  };

  return (
    <View style={styles.screen}>
      <View style={{ height: photoH + 40 }}>
        {photo ? (
          <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <PhotoPlaceholder size={120} style={[StyleSheet.absoluteFill, { paddingTop: insets.top }]} />
        )}
      </View>

      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 20) + 4 }]}>
        <Pressable onPress={back} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
          <Icon name="arrowLeft" width={24} height={13.4} />
        </Pressable>
        <Text style={[styles.topTitle, photo ? styles.onPhoto : null]}>Meal</Text>
        <Pressable
          onPress={() => toggleFavourite(meal.id)}
          style={styles.heartBg}
          accessibilityRole="button"
          accessibilityLabel={meal.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          accessibilityState={{ selected: meal.isFavourite }}
        >
          <Text style={[styles.heart, !meal.isFavourite && { color: colors.chipGrey }]}>♥</Text>
        </Pressable>
      </View>

      <View style={[styles.panel, { top: photoH }]}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 26, paddingBottom: 110 + insets.bottom, gap: 12 }}>
          <View style={styles.titleRow}>
            {editing ? (
              <TextInput
                value={title}
                onChangeText={setTitle}
                onSubmitEditing={saveTitle}
                onBlur={saveTitle}
                autoFocus
                maxLength={40}
                style={[styles.title, styles.titleInput]}
                returnKeyType="done"
                accessibilityLabel="Meal name"
              />
            ) : (
              <Pressable onPress={() => setEditing(true)} style={styles.titlePress} accessibilityRole="button" accessibilityLabel={`${meal.title}. Rename`}>
                <Text style={styles.title} numberOfLines={2}>
                  {meal.title}
                </Text>
                <Text style={styles.pencil}>✎</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.metaRow}>
            <Pressable onPress={pickType} accessibilityRole="button" accessibilityLabel="Change meal type">
              <Text style={styles.meta}>{mealDateLine(meal.mealDate, meal.mealType)} ▾</Text>
            </Pressable>
            <MacroLegend />
          </View>
          {typesOpen ? (
            <View style={styles.types}>
              {TYPES.map((t) => (
                <Chip
                  key={t}
                  label={MEAL_TYPE_LABEL[t]}
                  active={t === meal.mealType}
                  onPress={() => {
                    updateMeal(meal.id, { mealType: t });
                    setTypesOpen(false);
                  }}
                />
              ))}
            </View>
          ) : null}

          <View style={[styles.totalCard, shadow(4)]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.totalText}>
                {meal.isPartial ? 'Partial total' : 'Total'}
                {'  '}
                {formatEnergy(meal.totalCalories, unit)}
              </Text>
              <Text style={styles.note}>{notCountedNote(meal)}</Text>
            </View>
            <View style={styles.totalIcon}>
              <Icon name="dropGoldSm" size={18} />
            </View>
          </View>

          <View style={styles.macros}>
            {[
              { label: 'Carbs', v: meal.totalCarbs },
              { label: 'Fat', v: meal.totalFat },
              { label: 'Protein', v: meal.totalProtein },
            ].map((m) => (
              <View key={m.label} style={styles.macroBox}>
                <Text style={styles.macroValue}>{m.v.toFixed(1)}g</Text>
                <Text style={styles.macroLabel}>{m.label}</Text>
              </View>
            ))}
          </View>

          <View style={{ gap: 18, marginTop: 8 }}>
            {meal.foodItems.map((f) => (
              <FoodRow key={f.itemID} item={toScanItem(f)} energyUnit={unit} photo={meal.imageURL && meal.imageAspect ? { uri: meal.imageURL, aspect: meal.imageAspect } : null} />
            ))}
          </View>
        </ScrollView>
      </View>

      <LinearGradient
        colors={['rgba(237,238,201,0)', colors.cream]}
        locations={[0, 0.35]}
        style={[styles.buttons, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}
        pointerEvents="box-none"
      >
        <Button label="Delete Meal" variant="secondary" onPress={remove} style={{ flex: 1 }} />
        <Button label="Log Again" onPress={again} style={{ flex: 1 }} />
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sage },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 20, color: colors.black },
  onPhoto: { color: colors.white, textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 4 },
  heartBg: { width: 50, height: 49, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' },
  heart: { fontFamily: fonts.bold, fontSize: 20, color: colors.red },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.creamPanel, borderTopLeftRadius: radius.panel, borderTopRightRadius: radius.panel, overflow: 'hidden' },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  titlePress: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.black, flexShrink: 1 },
  titleInput: { flex: 1, borderBottomWidth: 1.5, borderBottomColor: colors.green, paddingVertical: 2 },
  pencil: { fontFamily: fonts.medium, fontSize: 16, color: colors.muted },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  meta: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  totalCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.whiteGlass, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 9 },
  totalText: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  note: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, marginTop: 4 },
  totalIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  macros: { flexDirection: 'row', gap: 9 },
  macroBox: { flex: 1, height: 52, borderRadius: radius.card, backgroundColor: colors.chipGrey, alignItems: 'center', justifyContent: 'center', gap: 2 },
  macroValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.black },
  macroLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.darkButton },
  buttons: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 14, paddingHorizontal: 24, paddingTop: 40 },
});
