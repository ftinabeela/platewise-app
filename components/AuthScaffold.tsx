// Shared layout of Log In, Sign Up, Forgot Password and Change Password:
// back circle + title, a gradient heading with an optional plate photo, then the cream panel.
// Scrolls and moves with the keyboard so no field is ever covered.

import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CreamPanel, GradientText, TopBar } from '@/components/ui/Layout';
import { IMAGES } from '@/src/data/images';
import { useLayout } from '@/src/lib/responsive';
import { colors, fonts } from '@/src/theme';

type Props = {
  title?: string;
  greeting?: string;
  heading?: string;
  headingSize?: number;
  subtitle?: string;
  plate?: 'large' | 'small';
  panelTitle?: string;
  panelText?: string;
  children: ReactNode;
  onBack?: (() => void) | null;
};

export function AuthScaffold({
  title = 'PlateWise',
  greeting,
  heading,
  headingSize = 40,
  subtitle,
  plate,
  panelTitle,
  panelText,
  children,
  onBack,
}: Props) {
  const insets = useSafeAreaInsets();
  const { s, width } = useLayout();
  const plateSize = plate === 'large' ? s(170) : s(150);

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <TopBar title={title} onBack={onBack} style={{ paddingBottom: 8 }} />
        {heading ? (
          <View style={[styles.hero, plate ? { minHeight: plateSize + 10 } : null]}>
            <View style={styles.heroText}>
              {greeting ? <Text style={styles.greeting}>{greeting}</Text> : null}
              <GradientText style={{ fontSize: headingSize, lineHeight: headingSize * 1.1 }}>{heading}</GradientText>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {plate ? (
              <Image
                source={plate === 'large' ? IMAGES.plate : IMAGES.plateSmall}
                style={[styles.plate, { width: plateSize, height: plateSize, right: Math.min(-18, width * -0.045) }]}
                contentFit="contain"
                accessible={false}
              />
            ) : null}
          </View>
        ) : null}
        <CreamPanel style={[styles.panel, { paddingBottom: insets.bottom + 32 }]}>
          {panelTitle ? <Text style={styles.panelTitle}>{panelTitle}</Text> : null}
          {panelText ? <Text style={styles.panelText}>{panelText}</Text> : null}
          {children}
        </CreamPanel>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.white },
  hero: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24, justifyContent: 'center' },
  heroText: { maxWidth: '62%', gap: 6 },
  greeting: { fontFamily: fonts.medium, fontSize: 16, color: colors.label },
  subtitle: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, marginTop: 2 },
  plate: { position: 'absolute', top: 0 },
  panel: { flexGrow: 1, gap: 14 },
  panelTitle: { fontFamily: fonts.semibold, fontSize: 20, color: colors.black },
  panelText: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, marginTop: -4 },
});
