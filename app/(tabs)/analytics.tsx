// tab/analytics (Figma 144:396), replaces Chat. Weights, today's calories against the target,
// and the share of calories from carbs, fat and protein for each day (or week).
// Bar height = that day's calories as a % of the daily target. Tap a bar to see its split.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { WeightSheet, type WeightKind } from '@/components/WeightSheet';
import { AppHeader } from '@/components/ui/Layout';
import { MacroLegend } from '@/components/ui/Nutrition';
import { useAuth } from '@/context/AuthContext';
import { Icon } from '@/src/icons/Icon';
import { DEFAULT_TARGET_CALORIES } from '@/src/lib/calories';
import { energyValue, formatEnergy, formatWeight } from '@/src/lib/format';
import { macroPercents } from '@/src/lib/meals';
import { useTabBarSpace } from '@/src/lib/responsive';
import { useData } from '@/src/state/DataContext';
import type { Meal } from '@/src/types/app';
import { colors, fonts, radius, shadow } from '@/src/theme';

type Period = 'week' | 'month';
type Bar = { label: string; kcal: number; carbs: number; fat: number; protein: number; isCurrent: boolean; hasData: boolean };

const DAY = 86_400_000;
const CHART_H = 220;

function startOfDay(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function sumMeals(list: Meal[]) {
  return list.reduce(
    (s, m) => ({ kcal: s.kcal + m.totalCalories, carbs: s.carbs + m.totalCarbs, fat: s.fat + m.totalFat, protein: s.protein + m.totalProtein }),
    { kcal: 0, carbs: 0, fat: 0, protein: 0 },
  );
}

function buildBars(meals: Meal[], period: Period, now: number): Bar[] {
  const today = startOfDay(now);
  if (period === 'week') {
    const dow = (new Date(today).getDay() + 6) % 7; // Monday = 0
    const monday = today - dow * DAY;
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => {
      const from = monday + i * DAY;
      const list = meals.filter((m) => m.mealDate >= from && m.mealDate < from + DAY);
      return { label, ...sumMeals(list), isCurrent: from === today, hasData: list.length > 0 };
    });
  }
  // Month: the last four weeks, as the average day in each week.
  return [3, 2, 1, 0].map((w, i) => {
    const to = today + DAY - w * 7 * DAY;
    const from = to - 7 * DAY;
    const list = meals.filter((m) => m.mealDate >= from && m.mealDate < to);
    const days = new Set(list.map((m) => startOfDay(m.mealDate))).size || 1;
    const s = sumMeals(list);
    return {
      label: w === 0 ? 'This wk' : `W${i + 1}`,
      kcal: s.kcal / days,
      carbs: s.carbs / days,
      fat: s.fat / days,
      protein: s.protein / days,
      isCurrent: w === 0,
      hasData: list.length > 0,
    };
  });
}

export default function Analytics() {
  const { profile } = useAuth();
  const { meals, settings, weights } = useData();
  const bottomSpace = useTabBarSpace();
  const [sheet, setSheet] = useState<WeightKind | null>(null);
  const [period, setPeriod] = useState<Period>('week');
  const [selected, setSelected] = useState<number | null>(null);
  // "Today" is refreshed whenever the tab is opened.
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(useCallback(() => setNow(Date.now()), []));

  const unit = settings.energyUnit;
  const target = profile?.targetCalories ?? DEFAULT_TARGET_CALORIES;
  const today = startOfDay(now);
  const eaten = meals.filter((m) => m.mealDate >= today).reduce((s, m) => s + m.totalCalories, 0);
  const scaleMax = Math.max(2000, Math.ceil((Math.max(target, eaten) * 1.03) / 500) * 500);
  const rangeLow = Math.round((target * 0.36) / 10) * 10;

  const current = profile?.currentWeight ?? null;
  const goal = profile?.targetWeight ?? null;
  const start = weights[0]?.kg ?? current;
  const progress =
    current != null && goal != null && start != null && start !== goal
      ? Math.max(0, Math.min(1, (current - start) / (goal - start)))
      : current != null && goal != null && current === goal
        ? 1
        : 0;

  const bars = useMemo(() => buildBars(meals, period, now), [meals, period, now]);
  const defaultIndex = Math.max(0, bars.findIndex((b) => b.isCurrent));
  const active = selected ?? defaultIndex;
  const activeBar = bars[active];
  const split = activeBar ? macroPercents(activeBar.carbs, activeBar.fat, activeBar.protein) : { carbs: 0, fat: 0, protein: 0 };

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        <View style={styles.weights}>
          <View style={[styles.weightCard, shadow(4)]}>
            <View style={styles.weightTop}>
              <View style={[styles.weightIcon, { backgroundColor: '#E9EAC4' }]}>
                <Icon name="trophy" width={27} height={23} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.weightLabel}>Target Weight</Text>
                <View style={styles.weightValueRow}>
                  <Text style={styles.weightValue}>{goal != null ? formatWeight(goal, settings.weightUnit) : '–'}</Text>
                  <Text style={styles.pct}>{Math.round(progress * 100)}%</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                </View>
              </View>
            </View>
            <Pressable onPress={() => setSheet('target')} style={[styles.update, styles.updateLight]} accessibilityRole="button" accessibilityLabel="Update target weight">
              <Text style={styles.updateText}>Update</Text>
            </Pressable>
          </View>

          <View style={[styles.weightCard, shadow(4)]}>
            <View style={styles.weightTop}>
              <View style={[styles.weightIcon, { backgroundColor: colors.pink }]}>
                <Icon name="userProfile01" size={24} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.weightLabel}>Current Weight</Text>
                <Text style={styles.weightValue}>{current != null ? formatWeight(current, settings.weightUnit) : '–'}</Text>
              </View>
            </View>
            <Pressable onPress={() => setSheet('current')} style={[styles.update, styles.updateDark]} accessibilityRole="button" accessibilityLabel="Update current weight">
              <Text style={[styles.updateText, { color: colors.white }]}>Update</Text>
            </Pressable>
          </View>
        </View>

        <Pressable onPress={() => router.push('/journal')} style={[styles.card, { backgroundColor: colors.lightSage }, shadow(4)]} accessibilityRole="button" accessibilityLabel="Daily calories. Open Meal Journal">
          <View style={styles.cardHeader}>
            <View style={styles.flameBg}>
              <Icon name="flame" width={21} height={23} />
            </View>
            <Text style={styles.cardTitle}>Daily Calories</Text>
            <Icon name="chevronRight" size={12} />
          </View>
          <Text style={styles.bigNumber}>{formatEnergy(eaten, unit)}</Text>
          <Text style={styles.muted13}>Target: {formatEnergy(target, unit)}</Text>
          <View style={styles.calTrack}>
            <View style={[styles.calFill, { width: `${Math.min(100, (eaten / scaleMax) * 100)}%` }]} />
            <View style={[styles.targetMark, { left: `${Math.min(100, (target / scaleMax) * 100)}%` }]} />
          </View>
          <View style={styles.scaleRow}>
            <Text style={styles.muted11}>0</Text>
            <Text style={styles.muted11}>{energyValue(scaleMax, unit).toLocaleString('en-US')}</Text>
          </View>
          <View style={styles.rangeRow}>
            <View style={styles.swatch} />
            <Text style={styles.muted11}>Target: Range</Text>
            <View style={styles.rangeLine} />
            <Text style={styles.rangeText}>
              {energyValue(rangeLow, unit).toLocaleString('en-US')} - {energyValue(target, unit).toLocaleString('en-US')}
            </Text>
          </View>
        </Pressable>

        <View style={[styles.card, { backgroundColor: colors.sage }, shadow(4)]}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Nutrition (%)</Text>
            <Pressable
              onPress={() => {
                setPeriod((p) => (p === 'week' ? 'month' : 'week'));
                setSelected(null);
              }}
              style={styles.period}
              accessibilityRole="button"
              accessibilityLabel={`Showing ${period === 'week' ? 'this week' : 'the last month'}. Switch`}
            >
              <Text style={styles.periodText}>{period === 'week' ? 'Week' : 'Month'}</Text>
              <Icon name="chevronDown" width={10} height={6} />
            </Pressable>
          </View>

          <View style={styles.chart}>
            <View style={styles.yAxis}>
              {[100, 75, 50, 25].map((v) => (
                <Text key={v} style={styles.axisText}>
                  {v}
                </Text>
              ))}
            </View>
            <View style={styles.barsArea}>
              {bars.map((b, i) => {
                const pct = Math.min(100, (b.kcal / target) * 100);
                const h = Math.max(b.hasData ? 12 : 4, (pct / 100) * CHART_H);
                const isActive = i === active && b.hasData;
                const sp = macroPercents(b.carbs, b.fat, b.protein);
                return (
                  <Pressable
                    key={b.label}
                    style={styles.barCol}
                    onPress={() => setSelected(i)}
                    accessibilityRole="button"
                    accessibilityLabel={`${b.label}: ${Math.round(pct)}% of target`}
                  >
                    <View style={[styles.barTrack, { height: CHART_H }]}>
                      {isActive ? (
                        <View style={{ height: h, gap: 2 }}>
                          <View style={[styles.seg, { flex: Math.max(sp.carbs, 1), backgroundColor: colors.carbs }]} />
                          <View style={[styles.seg, { flex: Math.max(sp.protein, 1), backgroundColor: colors.protein }]} />
                          <View style={[styles.seg, { flex: Math.max(sp.fat, 1), backgroundColor: colors.fat }]} />
                        </View>
                      ) : (
                        <View style={[styles.bar, { height: h, opacity: b.hasData ? 1 : 0.45 }]} />
                      )}
                    </View>
                    <Text style={[styles.dayText, b.isCurrent && { fontFamily: fonts.extrabold }]}>{b.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {activeBar?.hasData ? (
            <View style={styles.tooltip} accessibilityLiveRegion="polite">
              <Text style={styles.tooltipTitle}>
                {activeBar.label} · {formatEnergy(activeBar.kcal, unit)}
              </Text>
              {(['carbs', 'protein', 'fat'] as const).map((k) => (
                <View key={k} style={styles.tooltipRow}>
                  <View style={[styles.tooltipDot, { backgroundColor: colors[k] }]} />
                  <Text style={styles.tooltipLabel}>{k === 'carbs' ? 'Carbs' : k === 'fat' ? 'Fat' : 'Protein'}</Text>
                  <Text style={styles.tooltipValue}>{Math.round(split[k])}%</Text>
                  <Text style={styles.tooltipTarget}>target {settings.macroTargets[k]}%</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.muted11, { textAlign: 'center', marginTop: 10 }]}>No meals logged for {activeBar?.label ?? 'this day'} yet.</Text>
          )}

          <MacroLegend variant="colour" style={{ justifyContent: 'center', marginTop: 14 }} />
        </View>
      </ScrollView>

      <WeightSheet visible={sheet !== null} kind={sheet ?? 'current'} onClose={() => setSheet(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 12, paddingTop: 16, gap: 20, width: '100%', maxWidth: 600, alignSelf: 'center' },
  weights: { flexDirection: 'row', gap: 12 },
  weightCard: { flex: 1, backgroundColor: colors.sage, borderRadius: radius.card, padding: 8, paddingBottom: 12, gap: 12 },
  weightTop: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  weightIcon: { width: 50, height: 49, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  weightLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, marginTop: 2 },
  weightValueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  weightValue: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black, marginTop: 4 },
  pct: { fontFamily: fonts.medium, fontSize: 11, color: colors.black },
  progressTrack: { height: 7, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.6)', marginTop: 6, overflow: 'hidden' },
  progressFill: { height: 7, borderRadius: 28, backgroundColor: colors.greenDark },
  update: { height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', marginHorizontal: 11, borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.25)' },
  updateLight: { backgroundColor: 'rgba(255,255,255,0.7)' },
  updateDark: { backgroundColor: colors.darkButton },
  updateText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.black },
  card: { borderRadius: radius.card, padding: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  flameBg: { width: 50, height: 47, borderRadius: 25, backgroundColor: '#CECECE', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  bigNumber: { fontFamily: fonts.semibold, fontSize: 20, color: colors.black, marginTop: 14 },
  muted13: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginTop: 6 },
  muted11: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  calTrack: { height: 15, borderRadius: 28, backgroundColor: colors.track, marginTop: 14, overflow: 'visible' },
  calFill: { height: 15, borderRadius: 28, backgroundColor: colors.brown },
  targetMark: { position: 'absolute', top: -3, width: 2, height: 21, marginLeft: -1, backgroundColor: colors.black, opacity: 0.4 },
  scaleRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  rangeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  swatch: { width: 13, height: 13, borderRadius: 2, backgroundColor: colors.brown },
  rangeLine: { flex: 1, height: 1, backgroundColor: colors.muted, opacity: 0.5 },
  rangeText: { fontFamily: fonts.extrabold, fontSize: 12, color: colors.muted },
  chartHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chartTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  period: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.periodPill, borderRadius: radius.pill, paddingHorizontal: 13, height: 32 },
  periodText: { fontFamily: fonts.medium, fontSize: 12, color: '#666363' },
  chart: { flexDirection: 'row', marginTop: 18 },
  yAxis: { height: CHART_H, justifyContent: 'space-between', paddingRight: 6, paddingTop: 0, paddingBottom: CHART_H / 4 - 14 },
  axisText: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  barsArea: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 8, maxWidth: 40 },
  barTrack: { width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', backgroundColor: colors.barGrey, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  seg: { width: '100%', borderRadius: 7 },
  dayText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  tooltip: { marginTop: 14, backgroundColor: 'rgba(239,239,239,0.95)', borderRadius: radius.card, padding: 12, gap: 6 },
  tooltipTitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.black },
  tooltipRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tooltipDot: { width: 9, height: 9, borderRadius: 5 },
  tooltipLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, width: 52 },
  tooltipValue: { fontFamily: fonts.semibold, fontSize: 11, color: colors.black, width: 36 },
  tooltipTarget: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
});
