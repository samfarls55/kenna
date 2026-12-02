import { useWindowDimensions, type TextStyle } from 'react-native';

import { colors } from './colors';

// Loaded in src/app/_layout.tsx. One file per weight, so weight is set by family, never fontWeight.
export const fonts = {
  display: 'YoungSerif_400Regular',
  body: 'Onest_400Regular',
  medium: 'Onest_500Medium',
  semiBold: 'Onest_600SemiBold',
} as const;

// Apple's text-style sizes. Young Serif for Person names and titles, Onest for everything else.
export const type = {
  largeTitle: { fontFamily: fonts.display, fontSize: 34, color: colors.text },
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.text },
  rank: { fontFamily: fonts.display, fontSize: 22, color: colors.secondaryText },
  headline: { fontFamily: fonts.semiBold, fontSize: 17, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 17, color: colors.text },
  callout: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  subhead: { fontFamily: fonts.body, fontSize: 15, color: colors.secondaryText },
  footnote: { fontFamily: fonts.medium, fontSize: 13, color: colors.secondaryText },
} as const satisfies Record<string, TextStyle>;

/**
 * True at the iOS accessibility text sizes (AX1 and up; xxxLarge is 1.35), like SwiftUI's
 * isAccessibilitySize. Rows stack there instead of squeezing their text.
 */
export function useLargeText(): boolean {
  return useWindowDimensions().fontScale > 1.4;
}
