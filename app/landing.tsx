// screen/landing (Figma 130:119). App start when logged out.

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { GoldCircle } from '@/components/ui/Controls';
import { GradientText } from '@/components/ui/Layout';
import { IMAGES } from '@/src/data/images';
import { useLayout } from '@/src/lib/responsive';
import { colors, fonts, radius } from '@/src/theme';

// Food tags on the hero photo, as fractions of the photo (Figma positions / 402 x 540).
const TAGS = [
  { label: 'Cucumber', x: 0.1, y: 0.33 },
  { label: 'Anchovies', x: 0.57, y: 0.33 },
  { label: 'Rice', x: 0.37, y: 0.46 },
  { label: 'Egg', x: 0.15, y: 0.61 },
  { label: 'Sambal', x: 0.62, y: 0.67 },
];

export default function Landing() {
  const insets = useSafeAreaInsets();
  const { width, height } = useLayout();
  // 540 of 874 in Figma; keep room for the text on short phones.
  const heroHeight = Math.min(height * 0.6, width * 1.35, height - 330);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 16 }} bounces={false}>
      <View style={[styles.hero, { height: heroHeight }]}>
        <Image source={IMAGES.hero} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="A plate of nasi lemak" />
        <LinearGradient colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)']} locations={[0, 0.4]} style={StyleSheet.absoluteFill} />
        {TAGS.map((t) => (
          <View key={t.label} style={[styles.tag, { left: `${t.x * 100}%`, top: `${t.y * 100}%` }]}>
            <View style={styles.tagDot} />
            <Text style={styles.tagText}>{t.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.pager}>
        <View style={[styles.pagerDot, styles.pagerActive]} />
        <View style={styles.pagerDot} />
        <View style={styles.pagerDot} />
      </View>

      <View style={styles.body}>
        <GradientText style={{ fontSize: 36, lineHeight: 40 }}>{'Snap Your Plate,\nKnow Your Meal'}</GradientText>
        <Text style={styles.subtitle}>
          Take one photo of your meal. PlateWise finds each food on the plate and estimates its calories and nutrients.
        </Text>
        <View style={{ flex: 1, minHeight: 16 }} />
        <Button
          label="Get Started"
          height={56}
          onPress={() => router.push('/signup')}
          trailing={
            <GoldCircle size={44} label="">
              <Text style={styles.arrow}>→</Text>
            </GoldCircle>
          }
        />
        <Pressable onPress={() => router.push('/login')} hitSlop={10} accessibilityRole="link" style={styles.loginLink}>
          <Text style={styles.link}>I already have an account</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  hero: {
    width: '100%',
    borderBottomLeftRadius: radius.panel,
    borderBottomRightRadius: radius.panel,
    overflow: 'hidden',
    backgroundColor: colors.sage,
  },
  tag: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.whiteTag,
    borderRadius: radius.pill,
    paddingLeft: 10,
    paddingRight: 12,
    paddingVertical: 6,
    borderBottomWidth: 3,
    borderBottomColor: 'rgba(0,0,0,0.25)',
  },
  tagDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.green },
  tagText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.black },
  pager: { flexDirection: 'row', gap: 6, alignSelf: 'center', marginTop: 26 },
  pagerDot: { width: 8, height: 6, borderRadius: 3, backgroundColor: colors.chipGrey },
  pagerActive: { width: 22, backgroundColor: colors.darkButton },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 24, gap: 14 },
  subtitle: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 18, color: colors.muted },
  arrow: { fontFamily: fonts.bold, fontSize: 20, color: colors.black, marginTop: -2 },
  loginLink: { alignSelf: 'center', paddingVertical: 4 },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.green },
});
