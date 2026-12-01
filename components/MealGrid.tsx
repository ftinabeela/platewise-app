// Two-column (three on wide screens) grid of meal tiles on a cream panel.
// Used by Favourites and Meal Journal.

import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { MealTile } from '@/components/ui/MealCards';
import { useLayout } from '@/src/lib/responsive';
import { useData } from '@/src/state/DataContext';
import type { Meal } from '@/src/types/app';
import { colors, radius } from '@/src/theme';

export function MealGrid({ meals, footer, empty }: { meals: Meal[]; footer?: ReactNode; empty?: ReactNode }) {
  const { width } = useLayout();
  const { settings, toggleFavourite } = useData();
  const cols = width >= 700 ? 3 : 2;
  // Keep the tiles clear of the panel's 60 px rounded corners.
  const pad = 22;
  const gap = 14;
  const inner = Math.min(width, 900) - pad * 2;
  const tileWidth = (inner - gap * (cols - 1)) / cols;

  return (
    <View style={[styles.panel, { paddingHorizontal: pad }]}>
      {meals.length === 0 ? (
        empty
      ) : (
        <View style={[styles.grid, { gap }]}>
          {meals.map((m) => (
            <MealTile
              key={m.id}
              meal={m}
              width={tileWidth}
              energyUnit={settings.energyUnit}
              onPress={() => router.push({ pathname: '/meal/[id]', params: { id: m.id } })}
              onToggleFavourite={() => toggleFavourite(m.id)}
            />
          ))}
        </View>
      )}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexGrow: 1,
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.panel,
    borderTopRightRadius: radius.panel,
    paddingTop: 40,
    gap: 24,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', maxWidth: 900, alignSelf: 'center' },
});
