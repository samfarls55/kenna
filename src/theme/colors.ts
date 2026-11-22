import { DynamicColorIOS, Platform, useColorScheme, type ColorValue } from 'react-native';

// Kept Letter. Contrast ratios are against background, then surface.
const ink = {
  linen: '#F2EDE4',
  ironInk: '#23262B',
  tobacco: '#8A5A3B',
  litTobacco: '#C9946B',
  sageSlate: '#7C8B83',
  deepSage: '#56625C',
  paleSage: '#9AA8A0',
  foldedPage: '#E3DACB',
  nightPage: '#2E3238',
};

export const palettes = {
  light: {
    background: ink.linen,
    surface: ink.foldedPage, // cards, Prior context, note fields
    text: ink.ironInk, // 13.0 / 11.0
    secondaryText: ink.deepSage, // 5.5 / 4.6
    accent: ink.tobacco, // Next up, the one main action. 5.0 / 4.2: large text only on surface
    onAccent: ink.linen, // 5.0
    quiet: ink.sageSlate, // dividers and icons only, never text
    scrim: 'rgba(35, 38, 43, 0.55)', // behind the Conversation check dialog
  },
  dark: {
    background: ink.ironInk,
    surface: ink.nightPage,
    text: ink.linen, // 13.0 / 11.1
    secondaryText: ink.paleSage, // 6.1 / 5.2
    accent: ink.litTobacco, // 5.7 / 4.9
    onAccent: ink.ironInk, // 5.7
    quiet: ink.sageSlate,
    scrim: 'rgba(0, 0, 0, 0.6)',
  },
};

type Role = keyof typeof palettes.light;

/**
 * Static colors for StyleSheets. On iOS each one follows light and dark on its own.
 * The web preview stays light.
 */
export const colors = Object.fromEntries(
  (Object.keys(palettes.light) as Role[]).map((role) => [
    role,
    Platform.OS === 'ios'
      ? DynamicColorIOS({ light: palettes.light[role], dark: palettes.dark[role] })
      : palettes.light[role],
  ]),
) as Record<Role, ColorValue>;

/** Light or dark, matching `colors`: the phone's setting on iOS, always light in the web preview. */
export function useScheme(): 'light' | 'dark' {
  const scheme = useColorScheme();
  return Platform.OS === 'ios' && scheme === 'dark' ? 'dark' : 'light';
}

/** Plain hex strings for APIs that can't take a dynamic color: navigation themes, icons. */
export function useColors() {
  return palettes[useScheme()];
}

/** The iOS default contact monogram (Messages, Contacts): white initials on a gray gradient. Same in light and dark. */
export const monogram = { top: '#A5ABB8', bottom: '#858994', initials: '#FFFFFF' } as const;
