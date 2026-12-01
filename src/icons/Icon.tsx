// Draws one of the icons exported from Figma (src/icons/svgs.ts).
// Keeps each icon's own aspect ratio; pass `size` for square icons or width/height otherwise.

import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { SVGS } from '@/src/icons/svgs';

export type IconName = keyof typeof SVGS;

type Props = {
  name: IconName;
  size?: number;
  width?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

function IconBase({ name, size = 24, width, height, style }: Props) {
  return <SvgXml xml={SVGS[name]} width={width ?? size} height={height ?? size} style={style} />;
}

export const Icon = memo(IconBase);
