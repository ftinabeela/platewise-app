// The user's profile picture, or the profile icon when there is none.

import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/src/icons/Icon';
import { useData } from '@/src/state/DataContext';

export function Avatar({ size, fallback = 'outline', style }: { size: number; fallback?: 'outline' | 'filled'; style?: StyleProp<ViewStyle> }) {
  const { settings } = useData();
  const uri = settings.avatarUri;
  if (uri) {
    return (
      <View style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }, style]}>
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="Your profile picture" />
      </View>
    );
  }
  return fallback === 'outline' ? (
    <Icon name="userProfile" width={size} height={size * 0.95} style={style} />
  ) : (
    <Icon name="userProfile01" size={size * 0.5} style={style} />
  );
}
