// PlateWise design tokens, taken from the Figma file (see docs/app-plan.md, rule 4).
// Every screen and component reads colours, radii and fonts from here. Do not hard-code them.

import { Platform } from 'react-native';

export const colors = {
  sage: '#BFD8BD',
  cream: '#EDEEC9',
  lightSage: '#DDE7C7',
  chipGrey: '#B3B6B3',
  muted: '#786D6D',
  green: '#4CA356',
  /** Dark buttons: black at 66%. */
  darkButton: 'rgba(0, 0, 0, 0.66)',
  black: '#000000',
  white: '#FFFFFF',
  bg: '#FFFFFF',
  text: '#1D1D1D',
  danger: '#B3402F',
};

export const radius = {
  card: 15,
  pill: 21,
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
        shadowOpacity: 0.12,
        shadowRadius: level * 2,
        shadowOffset: { width: 0, height: level },
      },
      android: { elevation: level * 2 },
      default: {},
    }) ?? {}
  );
}
