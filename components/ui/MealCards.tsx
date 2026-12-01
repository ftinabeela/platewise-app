// PW/Scan Card (Home carousel) and the photo tile used by Favourites and Meal Journal.

import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PhotoPlaceholder } from '@/components/ui/Layout';
import { MacroIcon } from '@/components/ui/Nutrition';
import { SAMPLE_MEAL_IMAGES } from '@/src/data/images';
import { formatEnergy, relativeDay, type EnergyUnit } from '@/src/lib/format';
import { macroPercents } from '@/src/lib/meals';
import type { Meal } from '@/src/types/app';
import { colors, fonts, radius, shadow } from '@/src/theme';

function MealPhoto({ meal, size }: { meal: Meal; size: number }) {
  const src = meal.imageURL ? { uri: meal.imageURL } : meal.sampleImage ? SAMPLE_MEAL_IMAGES[meal.sampleImage] : null;
  return (
    <View style={[styles.round, { width: size, height: size, borderRadius: size / 2 }, shadow(4)]}>
      {src ? (
        <Image source={src} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" />
      ) : (
        <PhotoPlaceholder size={size * 0.62} showText={false} style={{ width: size, height: size, borderRadius: size / 2 }} />
      )}
    </View>
  );
}

/** Card width 255 and photo 190 in Figma; both scale with the screen. */
export function ScanCard({ meal, width, energyUnit, onPress }: { meal: Meal; width: number; energyUnit: EnergyUnit; onPress: () => void }) {
  const k = width / 255;
  const pct = macroPercents(meal.totalCarbs, meal.totalFat, meal.totalProtein);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ width, height: 370 * k }, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={`${meal.title}, ${formatEnergy(meal.totalCalories, energyUnit)}, ${relativeDay(meal.mealDate)}`}
    >
      <View style={[styles.cardBg, { top: 80 * k, borderRadius: radius.scanCard }]} />
      <View style={{ alignItems: 'center' }}>
        <MealPhoto meal={meal} size={190 * k} />
      </View>
      <Text style={styles.cardTitle} numberOfLines={1}>
        {meal.title}
      </Text>
      <Text style={styles.cardMeta}>
        {formatEnergy(meal.totalCalories, energyUnit)} · {relativeDay(meal.mealDate)}
      </Text>
      <View style={[styles.macros, { marginTop: 22 * k }]}>
        {(['carbs', 'fat', 'protein'] as const).map((kind) => (
          <View key={kind} style={styles.macro}>
            <MacroIcon kind={kind} size={24} />
            <Text style={styles.macroText}>{pct[kind].toFixed(1)}%</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

/** Photo tile: Favourites and Meal Journal grids. */
export function MealTile({
  meal,
  width,
  energyUnit,
  onPress,
  onToggleFavourite,
}: {
  meal: Meal;
  width: number;
  energyUnit: EnergyUnit;
  onPress: () => void;
  onToggleFavourite?: () => void;
}) {
  const src = meal.imageURL ? { uri: meal.imageURL } : meal.sampleImage ? SAMPLE_MEAL_IMAGES[meal.sampleImage] : null;
  const height = width * 0.98;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${meal.title}, ${formatEnergy(meal.totalCalories, energyUnit)}, ${meal.itemCount} foods`}
      style={({ pressed }) => [styles.tile, { width, height }, shadow(4), pressed && { opacity: 0.85 }]}
    >
      {src ? (
        <>
          <Image source={src} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={styles.tileShade} />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.tileEmpty]}>
          <Text style={styles.tileEmptyText}>Photo not saved</Text>
          <View style={[styles.tileCircle, { width: width * 0.37, height: width * 0.37, borderRadius: width }]} />
        </View>
      )}
      <View style={styles.tileBottom}>
        <Text style={[styles.tileTitle, !src && { color: colors.black }]} numberOfLines={1}>
          {meal.title}
        </Text>
        <View style={styles.tileRow}>
          <View style={styles.kcalPill}>
            <Text style={styles.kcalText}>{formatEnergy(meal.totalCalories, energyUnit)}</Text>
          </View>
          <Text style={[styles.foods, !src && { color: colors.muted }]}>
            {meal.itemCount} {meal.itemCount === 1 ? 'food' : 'foods'}
          </Text>
        </View>
      </View>
      {onToggleFavourite ? (
        <Pressable
          onPress={onToggleFavourite}
          hitSlop={8}
          style={styles.heart}
          accessibilityRole="button"
          accessibilityLabel={meal.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
        >
          <Text style={[styles.heartText, !meal.isFavourite && { color: colors.chipGrey }]}>♥</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { backgroundColor: colors.sage, overflow: 'hidden' },
  cardBg: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.cream },
  cardTitle: { marginTop: 12, textAlign: 'center', fontFamily: fonts.bold, fontSize: 20, color: colors.black, paddingHorizontal: 12 },
  cardMeta: { marginTop: 6, textAlign: 'center', fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  macros: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 28 },
  macro: { alignItems: 'center', gap: 6 },
  macroText: { fontFamily: fonts.bold, fontSize: 15, color: colors.black },
  tile: { borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.sage },
  tileShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.22)' },
  tileEmpty: { padding: 12 },
  tileEmptyText: { fontFamily: fonts.medium, fontSize: 10, color: colors.muted },
  tileCircle: { alignSelf: 'center', marginTop: 4, backgroundColor: colors.whiteGlass },
  tileBottom: { position: 'absolute', left: 12, right: 10, bottom: 12, gap: 8 },
  tileTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  tileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kcalPill: { backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  kcalText: { fontFamily: fonts.bold, fontSize: 12, color: colors.black },
  foods: { fontFamily: fonts.medium, fontSize: 11, color: colors.white },
  heart: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartText: { fontSize: 16, color: colors.red, marginTop: -1 },
});
