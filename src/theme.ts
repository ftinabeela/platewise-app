// PlateWise design tokens, taken from the Figma file "New screens (Claude)" (see docs/figma-map.md).
// Every screen and component reads colours, radii and fonts from here. Do not hard-code them.

import { Platform } from 'react-native';

export const colors = {
  // Brand
  sage: '#BFD8BD',
  cream: '#EDEEC9',
  creamPanel: 'rgba(237, 238, 201, 0.97)',
  lightSage: '#DDE7C7',
  chipGrey: '#B3B6B3',
  muted: '#786D6D',
  label: '#756D6D',
  placeholder: '#8D8686',
  green: '#4CA356',
  greenDark: '#359A3D',
  /** Text on the sage Custom badge (enough contrast). */
  greenDeep: '#336640',
  olive: '#838626',
  oliveTint: 'rgba(176, 179, 45, 0.22)',
  gold: '#D2A34B',
  goldTint: 'rgba(210, 163, 75, 0.25)',
  brown: '#9A5635',
  red: '#B33A2C',
  redTint: 'rgba(179, 58, 44, 0.12)',
  pink: '#E8C7C7',
  /** Dark buttons: black at 66%. */
  darkButton: 'rgba(0, 0, 0, 0.66)',
  whiteGlass: 'rgba(255, 255, 255, 0.66)',
  whiteTag: 'rgba(255, 255, 255, 0.8)',
  dim: 'rgba(0, 0, 0, 0.45)',
  black: '#000000',
  white: '#FFFFFF',
  bg: '#FFFFFF',
  text: '#000000',
  divider: '#E7E7E7',
  track: '#CDCAC9',
  barGrey: '#A6A6A6',
  periodPill: 'rgba(233, 233, 233, 0.66)',
  danger: '#B33A2C',
  // Chart colours (PW/Macro Legend, "Colour key")
  carbs: '#4BC142',
  fat: '#D2A34B',
  protein: '#4345BE',
};

/** Gold gradient used by the Scan button, the arrow circle and the +/- steppers. */
export const goldGradient = ['rgba(177, 150, 79, 0.33)', '#E1E3A2'] as const;

/** Colours that approximate the conic gradient on the big headings. */
export const headingGradient = ['#655E5E', '#6C8469', '#72AA75', '#B3B490'] as const;

export const radius = {
  chip: 10,
  card: 15,
  pill: 21,
  sheet: 30,
  scanCard: 32,
  panel: 60,
};

/**
 * Inter, loaded in app/_layout.tsx. With custom fonts, Android ignores `fontWeight`,
 * so pick the weight by family name instead.
 */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
};

/**
 * iPhone and Android draw shadows differently: iOS uses the shadow* props, Android uses elevation.
 * Always use this helper instead of writing either one by hand.
 */
export function shadow(level = 2): object {
  return (
    Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: level,
        shadowOffset: { width: 0, height: level },
      },
      android: { elevation: level * 1.5 },
      default: {},
    }) ?? {}
  );
}

/** Width of the frames in Figma (iPhone 17). Sizes scale from this. */
export const DESIGN_WIDTH = 402;
