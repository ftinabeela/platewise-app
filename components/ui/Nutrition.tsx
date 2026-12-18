// Nutrition pieces: PW/Badge/Estimated, PW/Badge/Check, PW/Macro Chip, PW/Macro Legend,
// PW/Food Row and PW/Icon Button/Delete.

import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { LOW_CONFIDENCE } from '@/src/config';
import { FOOD_IMAGES, IMAGES } from '@/src/data/images';
import { Icon, type IconName } from '@/src/icons/Icon';
import { formatEnergy, grams, type EnergyUnit } from '@/src/lib/format';
import { countStep, isCountItem, MAX_COUNT, stepperLabel } from '@/src/lib/nutrition';
import type { BBox } from '@/src/types/api';
import type { FoodSize, ScanItem } from '@/src/types/app';
import { colors, fonts, radius, shadow } from '@/src/theme';

export function EstimatedBadge() {
  return (
    <View style={[styles.badge, { backgroundColor: colors.whiteGlass }]}>
      <Text style={[styles.badgeText, { color: colors.green, fontFamily: fonts.medium }]}>Estimated</Text>
    </View>
  );
}

export function CheckBadge() {
  return (
    <View style={[styles.badge, { backgroundColor: colors.goldTint }]}>
      <Text style={[styles.badgeText, { color: colors.brown }]}>Check this</Text>
    </View>
  );
}

/** The user changed the number of pieces (quantity stepper). */
export function EditedBadge() {
  return (
    <View style={[styles.badge, { backgroundColor: colors.oliveTint }]}>
      <Text style={[styles.badgeText, { color: colors.olive, fontFamily: fonts.medium }]}>Edited</Text>
    </View>
  );
}

/** A food the user typed because it is not in our list. */
export function CustomBadge() {
  return (
    <View style={[styles.badge, { backgroundColor: colors.sage }]}>
      <Text style={[styles.badgeText, { color: colors.greenDeep, fontFamily: fonts.medium }]}>Custom</Text>
    </View>
  );
}

function StepButton({ sign, onPress, disabled, label }: { sign: '−' | '+'; onPress: () => void; disabled: boolean; label: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      // The circle is 20 px; the touch area is 44 px.
      hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.stepBtn, disabled && { opacity: 0.35 }]}
    >
      <Text style={styles.stepSign}>{sign}</Text>
    </Pressable>
  );
}

/** PW/Quantity Stepper: [−] 2 slices [+]. Only for foods counted by piece. */
export function QuantityStepper({ item, onChange }: { item: ScanItem; onChange: (count: number) => void }) {
  const step = countStep(item);
  const count = item.portion.count ?? 1;
  const label = stepperLabel(item);
  return (
    <View style={styles.stepper}>
      <StepButton sign="−" label={`Fewer ${item.display_name}`} disabled={count - step < step} onPress={() => onChange(count - step)} />
      <Text style={styles.stepLabel} numberOfLines={1} accessibilityLabel={`${item.display_name}: ${label}`}>
        {label}
      </Text>
      <StepButton sign="+" label={`More ${item.display_name}`} disabled={count + step > MAX_COUNT} onPress={() => onChange(count + step)} />
    </View>
  );
}

const SIZES: { key: FoodSize; label: string }[] = [
  { key: 'small', label: 'Small' },
  { key: 'medium', label: 'Medium' },
  { key: 'large', label: 'Large' },
];

/** Optional size of a custom food. A hint for portion calibration only; it never changes the calories. */
export function SizeChips({ value, onChange }: { value: FoodSize | null | undefined; onChange: (size: FoodSize | null) => void }) {
  return (
    <View style={{ gap: 5 }}>
      <View style={styles.macros}>
        {SIZES.map((s) => {
          const selected = value === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => onChange(selected ? null : s.key)}
              accessibilityRole="button"
              accessibilityLabel={`${s.label} size`}
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && { fontFamily: fonts.semibold }]}>{s.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.sizeCaption}>Optional size, used to calibrate portions</Text>
    </View>
  );
}

export type MacroKind = 'carbs' | 'fat' | 'protein';

const CHIP_ICON: Record<MacroKind, IconName> = { carbs: 'chipCarbs', fat: 'chipFat', protein: 'chipProtein' };
const LEGEND_ICON: Record<MacroKind, IconName> = { carbs: 'salad', fat: 'drop', protein: 'cube' };
const LABEL: Record<MacroKind, string> = { carbs: 'Carbs', fat: 'Fat', protein: 'Protein' };

export function MacroIcon({ kind, size = 24 }: { kind: MacroKind; size?: number }) {
  return <Icon name={LEGEND_ICON[kind]} size={size} />;
}

export function MacroChip({ kind, value, faded }: { kind: MacroKind; value: string; faded?: boolean }) {
  return (
    <View style={[styles.chip, faded && { opacity: 0.45 }]} accessibilityLabel={`${LABEL[kind]} ${value}`}>
      <Icon name={CHIP_ICON[kind]} width={14} height={16} />
      <Text style={styles.chipText}>{value}</Text>
    </View>
  );
}

/** Carbs = salad, Fat = drop, Protein = cube. "colour" adds the chart colours. */
export function MacroLegend({ variant = 'icons', style }: { variant?: 'icons' | 'colour'; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.legend, style]} accessibilityLabel="Carbs salad icon, Fat drop icon, Protein cube icon">
      {(['carbs', 'fat', 'protein'] as MacroKind[]).map((k) => (
        <View key={k} style={styles.legendItem}>
          {variant === 'colour' ? <View style={[styles.legendDot, { backgroundColor: colors[k] }]} /> : null}
          <MacroIcon kind={k} size={16} />
          <Text style={styles.legendText}>{LABEL[k]}</Text>
        </View>
      ))}
    </View>
  );
}

export function DeleteButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Remove ${label}`}
      style={({ pressed }) => [styles.delete, pressed && { opacity: 0.6 }]}
    >
      <Icon name="trash" size={18} />
    </Pressable>
  );
}

/** The meal photo a food was detected on: its uri and width ÷ height. */
export type FoodPhoto = { uri: string; aspect: number };

/**
 * Food picture. A detected food shows its own part of the meal photo (cropped to its box, with
 * a little margin). Otherwise the bundled picture for that food, or a plate icon.
 */
export function FoodThumb({
  foodKey,
  bbox,
  photo,
  width = 79,
  height = 74,
}: {
  foodKey: string;
  bbox?: BBox | null;
  photo?: FoodPhoto | null;
  width?: number;
  height?: number;
}) {
  if (photo && bbox && photo.aspect > 0 && bbox.w > 0 && bbox.h > 0) {
    // Work in units where the photo is `aspect` wide and 1 tall, then scale to cover the thumb.
    const pad = 0.08;
    const x0 = Math.max(0, bbox.x - bbox.w * pad);
    const y0 = Math.max(0, bbox.y - bbox.h * pad);
    const x1 = Math.min(1, bbox.x + bbox.w * (1 + pad));
    const y1 = Math.min(1, bbox.y + bbox.h * (1 + pad));
    const bx = x0 * photo.aspect;
    const bw = (x1 - x0) * photo.aspect;
    const by = y0;
    const bh = y1 - y0;
    const s = Math.max(width / bw, height / bh);
    return (
      <View style={[styles.thumb, { width, height, backgroundColor: colors.sage }]}>
        <Image
          source={{ uri: photo.uri }}
          contentFit="fill"
          style={{
            position: 'absolute',
            width: photo.aspect * s,
            height: s,
            left: -bx * s + (width - bw * s) / 2,
            top: -by * s + (height - bh * s) / 2,
          }}
        />
      </View>
    );
  }
  const src = FOOD_IMAGES[foodKey];
  if (src) {
    return (
      <View style={[styles.thumb, { width, height }]}>
        <Image source={src} style={StyleSheet.absoluteFill} contentFit="contain" />
      </View>
    );
  }
  return (
    <View style={[styles.thumb, styles.thumbEmpty, { width, height }, shadow(4)]}>
      <Image source={IMAGES.plateSmall} style={{ width: width * 0.62, height: height * 0.62 }} contentFit="contain" />
    </View>
  );
}

type FoodRowProps = {
  item: ScanItem;
  energyUnit?: EnergyUnit;
  /** Show "Check this" for low-confidence foods (Settings > Check low-confidence foods). */
  flagLowConfidence?: boolean;
  onDelete?: () => void;
  /** Meal photo, so detected foods show their own crop of it. */
  photo?: FoodPhoto | null;
  /** Given on the results screen: count foods get the quantity stepper. Saved meals are read-only. */
  onCountChange?: (count: number) => void;
  /** Given on the results screen: custom foods get the optional size chips. */
  onSizeChange?: (size: FoodSize | null) => void;
};

export function FoodRow({ item, energyUnit = 'kcal', flagLowConfidence = true, onDelete, photo, onCountChange, onSizeChange }: FoodRowProps) {
  const n = item.nutrition;
  const custom = item.source === 'custom';
  const stepper = !custom && isCountItem(item) && onCountChange;
  const lowConfidence = flagLowConfidence && item.confidence != null && item.confidence < LOW_CONFIDENCE;
  const right = n
    ? `~${item.portion.grams ?? '–'}g | ${formatEnergy(n.calories, energyUnit)}`
    : 'Not counted';
  return (
    <View style={styles.row}>
      <FoodThumb foodKey={item.food_key} bbox={item.bbox} photo={photo} />
      <View style={styles.info}>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={1}>
            {item.display_name}
          </Text>
          <Text style={styles.amount} numberOfLines={1}>
            {right}
          </Text>
        </View>
        <View style={styles.status}>
          {custom ? <CustomBadge /> : item.edited && n ? <EditedBadge /> : lowConfidence || !n ? <CheckBadge /> : <EstimatedBadge />}
          {stepper ? (
            <QuantityStepper item={item} onChange={stepper} />
          ) : !n || isCountItem(item) ? (
            // Only where it adds something: no grams to show ("Portion not available", "No calories yet"), or
            // a count ("2 slices") on a saved meal where the stepper is read-only. Otherwise the grams are
            // already top right, so the sub label would only repeat them.
            <Text style={styles.portion} numberOfLines={1}>
              {item.portion.label}
            </Text>
          ) : null}
        </View>
        {custom && onSizeChange ? (
          <SizeChips value={item.size} onChange={onSizeChange} />
        ) : (
          <View style={styles.macros}>
            <MacroChip kind="carbs" value={grams(n?.carbs_g)} faded={!n} />
            <MacroChip kind="fat" value={grams(n?.fat_g)} faded={!n} />
            <MacroChip kind="protein" value={grams(n?.protein_g)} faded={!n} />
          </View>
        )}
      </View>
      {onDelete ? (
        <View style={styles.deleteWrap}>
          <DeleteButton onPress={onDelete} label={item.display_name} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 11 },
  chip: {
    flex: 1,
    maxWidth: 75,
    minWidth: 58,
    height: 38,
    borderRadius: radius.chip,
    backgroundColor: colors.chipGrey,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chipText: { fontFamily: fonts.medium, fontSize: 12, color: colors.black },
  chipSelected: { backgroundColor: colors.sage, borderWidth: 2, borderColor: colors.olive },
  sizeCaption: { fontFamily: fonts.medium, fontSize: 11, color: colors.olive },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.whiteGlass, borderRadius: 14, padding: 2, flexShrink: 1 },
  stepBtn: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.oliveTint, alignItems: 'center', justifyContent: 'center' },
  stepSign: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 16, color: colors.black, includeFontPadding: false },
  stepLabel: { fontFamily: fonts.semibold, fontSize: 11, color: colors.black, flexShrink: 1 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  delete: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: { borderRadius: radius.card, overflow: 'hidden' },
  thumbEmpty: { backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  info: { flex: 1, gap: 6, minWidth: 0 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  amount: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  portion: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  macros: { flexDirection: 'row', gap: 9 },
  deleteWrap: { alignSelf: 'center' },
});
