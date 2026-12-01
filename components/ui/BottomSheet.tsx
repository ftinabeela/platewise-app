// White bottom sheet with a dimmed backdrop (Filter & Sort, Update Weight, the Settings sheets,
// Add a Food). Slides up, closes on the X, on the backdrop and with Android's back button.
// Tall content scrolls inside the sheet, so it also fits small phones and landscape.

import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CircleButton } from '@/components/ui/Controls';
import { colors, fonts, radius } from '@/src/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Pinned under the scrolling content (Save / Apply buttons). */
  footer?: ReactNode;
  /** Replace the round X with something else (Add a Food uses a "Close" link). */
  headerRight?: ReactNode;
  /** Fraction of the screen the sheet may use. */
  maxHeight?: number;
  background?: string;
};

export function BottomSheet({ visible, onClose, title, subtitle, children, footer, headerRight, maxHeight = 0.88, background = colors.white }: Props) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [slide] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      slide.setValue(0);
      Animated.spring(slide, { toValue: 1, useNativeDriver: true, bounciness: 0, speed: 16 }).start();
    }
  }, [visible, slide]);

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [height * 0.6, 0] });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.dim} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <Animated.View
          style={[
            styles.sheet,
            { maxHeight: height * maxHeight, paddingBottom: Math.max(insets.bottom, 16) + 8, backgroundColor: background, transform: [{ translateY }] },
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
            </View>
            {headerRight ?? <CircleButton icon="closeX" onPress={onClose} size={40} label="Close" />}
          </View>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false}>
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: colors.dim },
  sheet: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: 24,
    paddingTop: 12,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  handle: { alignSelf: 'center', width: 121, height: 5, borderRadius: 90, backgroundColor: colors.chipGrey, marginBottom: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  subtitle: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginTop: 4 },
  scroll: { flexGrow: 0 },
  content: { paddingTop: 16, paddingBottom: 8 },
  footer: { paddingTop: 12 },
});
