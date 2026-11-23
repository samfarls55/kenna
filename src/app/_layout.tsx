import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold } from '@expo-google-fonts/onest';
import { YoungSerif_400Regular } from '@expo-google-fonts/young-serif';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { CheckDialog } from '@/components/check-dialog';
import { UndoBar } from '@/components/undo-bar';
import { StoreProvider, useStore } from '@/store';
import { fonts, palettes, useScheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

const navFonts = {
  regular: { fontFamily: fonts.body, fontWeight: 'normal' },
  medium: { fontFamily: fonts.medium, fontWeight: 'normal' },
  bold: { fontFamily: fonts.semiBold, fontWeight: 'normal' },
  heavy: { fontFamily: fonts.semiBold, fontWeight: 'normal' },
} as const;

const navThemes = Object.fromEntries(
  (['light', 'dark'] as const).map((scheme) => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    const c = palettes[scheme];
    return [
      scheme,
      {
        ...base,
        fonts: navFonts,
        colors: {
          ...base.colors,
          primary: c.accent,
          background: c.background,
          card: c.background,
          text: c.text,
          border: c.quiet,
          notification: c.accent,
        },
      },
    ];
  }),
) as Record<'light' | 'dark', typeof DefaultTheme>;

// After a call started from Kenna, ask once whether the Conversation happened:
// the first time Kenna is back in front after the call opened the check, however
// iOS moved it aside during the call. The web preview can't leave for a call, so
// there it asks right away.
/** How long after Kenna is back in front the Conversation check appears. */
const ASK_AFTER = 300;

function CheckWatcher() {
  const { openCheck, refreshToday } = useStore();
  // Kenna has left the foreground since the check opened.
  const away = useRef(false);
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);
  const asked = useRef<string | undefined>(undefined);
  const [asking, setAsking] = useState<string>();

  const ask = (personId: string) => {
    asked.current = personId;
    setAsking(personId);
  };

  useEffect(() => {
    // The check opens when iOS starts the call, often while Kenna is already aside.
    away.current = openCheck !== undefined && AppState.currentState !== 'active';
    if (Platform.OS === 'web' && openCheck && asked.current !== openCheck) ask(openCheck);
  }, [openCheck]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') {
        clearTimeout(later.current);
        if (openCheck) away.current = true;
        return;
      }
      refreshToday();
      // Let Kenna come fully back into view first, so the question arrives instead of waiting there.
      if (openCheck && away.current && asked.current !== openCheck) later.current = setTimeout(() => ask(openCheck), ASK_AFTER);
      away.current = false;
    });
    return () => sub.remove();
  }, [openCheck, refreshToday]);

  useEffect(() => {
    if (!openCheck) asked.current = undefined;
  }, [openCheck]);

  return <CheckDialog personId={asking} onAnswer={() => setAsking(undefined)} />;
}

const sheet = { presentation: 'formSheet', headerShown: false, sheetGrabberVisible: true } as const;

export default function RootLayout() {
  const scheme = useScheme();
  const [loaded, fontError] = useFonts({ YoungSerif_400Regular, Onest_400Regular, Onest_500Medium, Onest_600SemiBold });

  // Hold the splash screen until the brand fonts are ready, so no text flashes in the system font.
  // If they fail, carry on in the system font rather than stay on the splash.
  const ready = loaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={navThemes[scheme]}>
      <StoreProvider>
        <StatusBar style="auto" />
        <CheckWatcher />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Kenna' }} />
          <Stack.Screen name="person/[id]" options={{ title: '', headerBackButtonDisplayMode: 'minimal' }} />
          <Stack.Screen name="check/[id]" options={{ ...sheet, sheetAllowedDetents: [0.5, 0.92], sheetInitialDetentIndex: 'last' }} />
          <Stack.Screen name="snooze/[id]" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
          <Stack.Screen name="conversation/[id]" options={{ ...sheet, sheetAllowedDetents: [0.6, 0.92] }} />
          <Stack.Screen name="prior-context/[id]" options={{ ...sheet, sheetAllowedDetents: [0.6, 0.92] }} />
          <Stack.Screen name="call/[id]" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
          <Stack.Screen name="number/[id]" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
          <Stack.Screen name="add-people" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
          <Stack.Screen name="rhythm/[label]" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
        </Stack>
        <UndoBar />
      </StoreProvider>
    </ThemeProvider>
  );
}
