// screen/journal (Figma 144:590). All meals, newest first. Placeholder card when there is
// no photo (decision 5). Tap → Meal Detail.

import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MealGrid } from '@/components/MealGrid';
import { Button } from '@/components/ui/Button';
import { AppHeader, EmptyCard } from '@/components/ui/Layout';
import { useData } from '@/src/state/DataContext';
import { colors, fonts } from '@/src/theme';

export default function Journal() {
  const insets = useSafeAreaInsets();
  const { meals } = useData();

  return (
    <View style={styles.screen}>
      <AppHeader onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Text style={styles.title} accessibilityRole="header">
          Meal Journal
        </Text>
        <MealGrid
          meals={meals}
          empty={
            <EmptyCard
              title="Your journal is empty"
              body="Saved meals show up here, newest first."
              action={<Button label="Scan a meal" onPress={() => router.navigate('/scan')} style={{ alignSelf: 'stretch', marginTop: 8 }} />}
            />
          }
          footer={<View style={{ height: insets.bottom + 24 }} />}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  title: { fontFamily: fonts.semibold, fontSize: 24, color: colors.black, paddingHorizontal: 48, paddingTop: 10, paddingBottom: 18 },
});
