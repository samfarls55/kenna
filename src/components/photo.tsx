import { Image, type ImageStyle } from 'expo-image';
import { useState } from 'react';
import type { StyleProp } from 'react-native';

/** Contact photo when there is one. With no photo, or if it fails, nothing renders. */
export function Photo({ source, size, style }: { source?: number; size: number; style?: StyleProp<ImageStyle> }) {
  const [failed, setFailed] = useState(false);
  if (!source || failed) return null;
  return (
    <Image
      source={source}
      onError={() => setFailed(true)}
      style={[{ width: size, height: size }, style]}
      contentFit="cover"
      accessibilityIgnoresInvertColors
    />
  );
}
