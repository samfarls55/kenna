import { Image } from 'expo-image';
import { useId, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { monogram } from '@/theme';

/** "Maya Chen" → "MC", "Dad" → "D": the first letters of the first and last words. */
function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = (word: string) => Array.from(word)[0] ?? '';
  return (first(words[0]) + (words.length > 1 ? first(words[words.length - 1]) : '')).toUpperCase();
}

/**
 * A Person's round image: the contact's own image as Contacts shows it, or, with none,
 * the iOS default monogram. Same size either way, so layouts never change. Decorative:
 * the name next to it carries the meaning.
 */
export function Photo({ name, source, size }: { name: string; source?: number; size: number }) {
  const [failed, setFailed] = useState(false);
  const gradient = `monogram-${useId().replace(/:/g, '')}`;
  const round = { width: size, height: size, borderRadius: size / 2 };

  if (source && !failed) {
    return (
      <Image
        source={source}
        onError={() => setFailed(true)}
        style={round}
        contentFit="cover"
        accessible={false}
        accessibilityIgnoresInvertColors
      />
    );
  }

  return (
    <View style={[round, styles.monogram]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={monogram.top} />
            <Stop offset="1" stopColor={monogram.bottom} />
          </LinearGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${gradient})`} />
      </Svg>
      {/* System font and no Dynamic Type on purpose: the initials are part of the image, copied from iOS. */}
      <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.4 }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  monogram: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  initials: { color: monogram.initials, fontWeight: '600', fontFamily: Platform.OS === 'ios' ? 'System' : undefined },
});
