import { Image } from 'expo-image';
import { useState } from 'react';

/** Contact photo when there is one. With no photo, or if it fails, nothing renders. */
export function Photo({ source, size }: { source?: number; size: number }) {
  const [failed, setFailed] = useState(false);
  if (!source || failed) return null;
  return (
    <Image
      source={source}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      contentFit="cover"
      accessibilityIgnoresInvertColors
    />
  );
}
