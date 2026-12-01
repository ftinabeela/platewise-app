// tab/home (Figma 144:295) and sheet/home-filter (145:406).
// Last Scans: carousel of the latest 5 meals (snap to card, pager dots). Search filters saved
// meals by title; Filter & Sort changes the order and meal type. Card → Meal Detail.

import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Chip, RadioRow } from '@/components/ui/Controls';
import { AppHeader, EmptyCard, GradientText, SectionLabel } from '@/components/ui/Layout';
import { ScanCard } from '@/components/ui/MealCards';
import { MacroLegend } from '@/components/ui/Nutrition';
import { useAuth } from '@/context/AuthContext';
import { Icon } from '@/src/icons/Icon';
import { MEAL_TYPE_LABEL } from '@/src/lib/format';
import { useLayout, useTabBarSpace } from '@/src/lib/responsive';
import { useData } from '@/src/state/DataContext';
import type { MealType } from '@/src/types/app';
import { colors, fonts, radius } from '@/src/theme';

type Sort = 'newest' | 'oldest' | 'az' | 'za';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'az', label: 'A to Z' },
  { value: 'za', label: 'Z to A' },
];
const TYPES: (MealType | 'all')[] = ['all', 'breakfast', 'lunch', 'dinner', 'snack'];

export default function Home() {
  const { profile } = useAuth();
  const { meals, settings, ready } = useData();
  const { width, contentWidth } = useLayout();
  const bottomSpace = useTabBarSpace();

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('newest');
  const [type, setType] = useState<MealType | 'all'>('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftSort, setDraftSort] = useState<Sort>('newest');
  const [draftType, setDraftType] = useState<MealType | 'all'>('all');
  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList>(null);

  const cardWidth = Math.min(255, contentWidth * 0.64);
  const gap = 20;
  const sidePad = (width - cardWidth) / 2;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = meals.filter((m) => (type === 'all' || m.mealType === type) && (!q || m.title.toLowerCase().includes(q)));
    list = [...list].sort((a, b) => {
      if (sort === 'oldest') return a.mealDate - b.mealDate;
      if (sort === 'az') return a.title.localeCompare(b.title);
      if (sort === 'za') return b.title.localeCompare(a.title);
      return b.mealDate - a.mealDate;
    });
    return q || type !== 'all' || sort !== 'newest' ? list.slice(0, 10) : list.slice(0, 5);
  }, [meals, query, sort, type]);

  const filtersOn = sort !== 'newest' || type !== 'all';

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + gap));
    if (p !== page) setPage(Math.max(0, Math.min(p, shown.length - 1)));
  };

  const openSheet = () => {
    setDraftSort(sort);
    setDraftType(type);
    setSheetOpen(true);
  };

  const resetTo = (list: () => void) => {
    list();
    setPage(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView contentContainerStyle={{ paddingBottom: bottomSpace }} keyboardShouldPersistTaps="handled">
        <View style={styles.top}>
          <Text style={styles.greeting}>Hi, {profile?.username ?? 'there'}!</Text>
          <GradientText style={styles.headline}>{'Let’s Check Your\nMeal Together'}</GradientText>

          <View style={styles.searchRow}>
            <View style={styles.search}>
              <Icon name="search" size={24} />
              <TextInput
                style={styles.searchInput}
                placeholder="Enter a food...."
                placeholderTextColor={colors.placeholder}
                value={query}
                onChangeText={(t) => resetTo(() => setQuery(t))}
                returnKeyType="search"
                accessibilityLabel="Search your meals"
                clearButtonMode="while-editing"
              />
            </View>
            <Pressable onPress={openSheet} style={styles.filter} accessibilityRole="button" accessibilityLabel="Filter and sort">
              <Icon name="filter" size={24} />
              {filtersOn ? <View style={styles.filterDot} /> : null}
            </Pressable>
          </View>

          <View style={styles.titleRow}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {query ? 'Search Results' : 'Last Scans'}
            </Text>
            <Pressable onPress={() => router.push('/journal')} hitSlop={10} accessibilityRole="link">
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>
          <MacroLegend style={{ marginTop: 8 }} />
        </View>

        {!ready ? null : shown.length === 0 ? (
          <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            {meals.length === 0 ? (
              <EmptyCard
                title="No scans yet"
                body="Tap the Scan button to photograph your first meal."
                action={<Button label="Scan a meal" onPress={() => router.navigate('/scan')} style={{ alignSelf: 'stretch', marginTop: 8 }} />}
              />
            ) : (
              <EmptyCard title="No matches" body="No saved meal matches your search or filter." />
            )}
          </View>
        ) : (
          <>
            <FlatList
              ref={listRef}
              data={shown}
              keyExtractor={(m) => m.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardWidth + gap}
              decelerationRate="fast"
              contentContainerStyle={{ paddingHorizontal: sidePad, gap, paddingTop: 14 }}
              onScroll={onScroll}
              scrollEventThrottle={32}
              renderItem={({ item }) => (
                <ScanCard meal={item} width={cardWidth} energyUnit={settings.energyUnit} onPress={() => router.push({ pathname: '/meal/[id]', params: { id: item.id } })} />
              )}
            />
            <View style={styles.pager} accessibilityLabel={`Card ${page + 1} of ${shown.length}`}>
              {shown.map((m, i) => (
                <View key={m.id} style={[styles.dot, i === page && styles.dotActive]} />
              ))}
            </View>
          </>
        )}
      </ScrollView>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filter & Sort"
        footer={
          <View style={styles.sheetButtons}>
            <Button
              label="Reset"
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => {
                setDraftSort('newest');
                setDraftType('all');
              }}
            />
            <Button
              label="Apply"
              style={{ flex: 1 }}
              onPress={() => {
                resetTo(() => {
                  setSort(draftSort);
                  setType(draftType);
                });
                setSheetOpen(false);
              }}
            />
          </View>
        }
      >
        <SectionLabel style={{ marginTop: 0 }}>Sort by</SectionLabel>
        {SORTS.map((s) => (
          <RadioRow key={s.value} label={s.label} selected={draftSort === s.value} onPress={() => setDraftSort(s.value)} />
        ))}
        <SectionLabel style={{ marginTop: 14, marginBottom: 8 }}>Meal type</SectionLabel>
        <View style={styles.chips}>
          {TYPES.map((t) => (
            <Chip key={t} label={t === 'all' ? 'All' : MEAL_TYPE_LABEL[t]} active={draftType === t} onPress={() => setDraftType(t)} />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  top: { paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  greeting: { fontFamily: fonts.medium, fontSize: 16, color: colors.label, marginTop: 2 },
  headline: { fontSize: 36, lineHeight: 42, marginTop: 4 },
  searchRow: { flexDirection: 'row', gap: 10, marginTop: 24 },
  search: {
    flex: 1,
    height: 54,
    borderRadius: radius.card,
    backgroundColor: colors.sage,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 14,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.black, height: '100%' },
  filter: { width: 55, height: 54, borderRadius: radius.card, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  filterDot: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.olive },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 26, paddingHorizontal: 6 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 20, color: colors.black },
  seeAll: { fontFamily: fonts.regular, fontSize: 14, color: colors.label },
  pager: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.chipGrey },
  dotActive: { width: 20, backgroundColor: colors.darkButton },
  sheetButtons: { flexDirection: 'row', gap: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
