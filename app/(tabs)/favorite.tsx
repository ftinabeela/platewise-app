// tab/favourites (Figma 132:251). Meals where isFavourite == true. Card → Meal Detail;
// the heart toggles isFavourite.

import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { MealGrid } from '@/components/MealGrid';
import { Button } from '@/components/ui/Button';
import { AppHeader, EmptyCard } from '@/components/ui/Layout';
import { useTabBarSpace } from '@/src/lib/responsive';
import { useData } from '@/src/state/DataContext';
import { colors, fonts, radius } from '@/src/theme';

export default function Favourites() {
  const { meals } = useData();
  const bottomSpace = useTabBarSpace();
  const favourites = meals.filter((m) => m.isFavourite);

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.intro}>
          <Text style={styles.title} accessibilityRole="header">
            Favourites
          </Text>
          <Text style={styles.subtitle}>Meals you saved. Tap one to log it again.</Text>
        </View>
        <MealGrid
          meals={favourites}
          empty={
            <EmptyCard
              title="No favourites yet"
              body="Open a meal and tap the heart to keep it here."
              action={<Button label="Open Meal Journal" onPress={() => router.push('/journal')} style={{ alignSelf: 'stretch', marginTop: 8 }} />}
            />
          }
          footer={
            <View style={[styles.tip, { marginBottom: bottomSpace }]}>
              <Text style={styles.tipText}>Tip: tap the heart on a meal&apos;s details page to add it here.</Text>
            </View>
          }
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  intro: { paddingHorizontal: 21, paddingTop: 10, paddingBottom: 18, gap: 6 },
  title: { fontFamily: fonts.semibold, fontSize: 24, color: colors.black },
  subtitle: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  tip: { backgroundColor: colors.sage, borderRadius: radius.card, padding: 16 },
  tipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.black },
});
