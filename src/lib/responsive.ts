// Sizes in the Figma frames are for a 402 pt wide iPhone 17. Phones range from about
// 320 pt (small Android, iPhone SE) to 440 pt (Pro Max) and tablets are wider still, so
// hero images and cards scale from the design width, within limits. Text sizes do not scale;
// the phone's own font-size setting already handles that.

import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DESIGN_WIDTH } from '@/src/theme';

export function useLayout() {
  const { width, height } = useWindowDimensions();
  // Tablets and landscape: keep the phone layout readable instead of stretching it.
  const contentWidth = Math.min(width, 560);
  const scale = Math.min(Math.max(contentWidth / DESIGN_WIDTH, 0.8), 1.25);
  const s = (n: number) => Math.round(n * scale);
  return { width, height, contentWidth, scale, s, isSmall: height < 700 };
}

/** Visible height of the floating tab bar (Figma: top at 778 of 874). */
export const TAB_BAR_HEIGHT = 96;

/** Bottom space a tab screen must leave so its last item is not hidden by the tab bar. */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + Math.max(0, insets.bottom - 34) + 24;
}
