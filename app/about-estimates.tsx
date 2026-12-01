// screen/about-estimates (Figma 179:1929). Static explanation of how the numbers are made.

import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopBar } from '@/components/ui/Layout';
import { colors, fonts, radius } from '@/src/theme';

const STEPS = [
  {
    title: '1 · Find the foods',
    body: 'A food-detection model (YOLO) draws a box around each food it recognises. Foods with low confidence are marked "Check this".',
  },
  {
    title: '2 · Estimate the portion',
    body:
      '• Count: whole items such as eggs are counted and multiplied by a reference weight.\n' +
      '• Reference band: rice is matched to the nearest of 100, 200, 300 or 400 g using the Singapore Food Atlas.\n' +
      '• Standard serving: other foods use a typical serving weight.\n' +
      'Every portion is marked "Estimated".',
  },
  {
    title: '3 · Work out the nutrients',
    body: "Grams × the food's calories, carbs, fat and protein per 100 g from SG FoodID (Singapore Health Promotion Board).",
  },
];

export default function AboutEstimates() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <TopBar title="How PlateWise estimates" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.intro}>From one photo, PlateWise does three things.</Text>
        {STEPS.map((s) => (
          <View key={s.title} style={styles.card}>
            <Text style={styles.cardTitle}>{s.title}</Text>
            <Text style={styles.cardBody}>{s.body}</Text>
          </View>
        ))}
        <View style={[styles.card, { backgroundColor: colors.cream }]}>
          <Text style={styles.cardTitle}>Please note</Text>
          <Text style={styles.cardBody}>All values are estimates, not medical advice. If you follow a medical diet, check with a dietitian.</Text>
        </View>
        <Text style={styles.sources}>Sources: Singapore Food Atlas (portion photos and weights) · SG FoodID nutrient database.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 12, width: '100%', maxWidth: 600, alignSelf: 'center' },
  intro: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  card: { backgroundColor: colors.lightSage, borderRadius: radius.card, padding: 16, gap: 6 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.black },
  cardBody: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: colors.black },
  sources: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, marginTop: 4 },
});
