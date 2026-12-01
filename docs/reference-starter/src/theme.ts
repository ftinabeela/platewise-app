// Approximate colours from the Figma screens. Replace with the exact Figma tokens when you have them.

import { Platform } from 'react-native';

export const colors = {
  bg: '#FFFFFF',
  surface: '#C9DFC6', // light green cards
  surfaceAlt: '#E6EAC8', // cream cards
  dark: '#2E4733',
  text: '#1F2A21',
  muted: '#6B7A6E',
  accent: '#CDAE55',
  danger: '#B3402F',
  border: '#D8E3D6',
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
