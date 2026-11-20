// Kenna brand tokens: Kept Letter palette, Two inks mark, Young Serif + Onest.
// Fonts load with @expo-google-fonts/young-serif and @expo-google-fonts/onest.
// Contrast ratios are against the background, then the surface.

export const palette = {
  linen: '#F2EDE4',
  ironInk: '#23262B',
  tobacco: '#8A5A3B',
  litTobacco: '#C9946B',
  sageSlate: '#7C8B83',
  deepSage: '#56625C',
  paleSage: '#9AA8A0',
  foldedPage: '#E3DACB',
  nightPage: '#2E3238',
} as const;

export const light = {
  background: palette.linen,
  surface: palette.foldedPage, // cards, Prior context, note fields
  text: palette.ironInk, // 13.0 / 11.0
  secondaryText: palette.deepSage, // 5.5 / 4.6
  accent: palette.tobacco, // Next up, the one main action. 5.0 / 4.2: large text only on surface
  onAccent: palette.linen, // 5.0
  quiet: palette.sageSlate, // dividers and icons only, never text
} as const;

export const dark = {
  background: palette.ironInk,
  surface: palette.nightPage,
  text: palette.linen, // 13.0 / 11.1
  secondaryText: palette.paleSage, // 6.1 / 5.2
  accent: palette.litTobacco, // 5.7 / 4.9
  onAccent: palette.ironInk, // 5.7
  quiet: palette.sageSlate, // dividers and icons only, never text
} as const;

export type Colors = { [K in keyof typeof light]: string };

export const fonts = {
  display: 'YoungSerif_400Regular', // Person names, screen titles, the wordmark
  body: 'Onest_400Regular',
  bodyMedium: 'Onest_500Medium',
  bodySemiBold: 'Onest_600SemiBold',
} as const;
