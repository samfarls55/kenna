import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold } from '@expo-google-fonts/onest';
import { YoungSerif_400Regular } from '@expo-google-fonts/young-serif';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, useColorScheme } from 'react-native';

import { CheckDialog } from '@/components/check-dialog';
import { UndoBar } from '@/components/undo-bar';
import { StoreProvider, useStore } from '@/store';
import { fonts, palettes } from '@/theme';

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

// After a call started from Kenna, ask once whether the Conversation happened.
// Only a real trip out of the app counts. Cancelling the iOS call prompt
// (inactive -> active) means no call, so it drops the check instead. The web
// preview can't leave for a call, so there it asks right away.
function CheckWatcher() {
  const { openCheck, refreshToday, clearCheck } = useStore();
  const leftApp = useRef(false);
  const asked = useRef<string | undefined>(undefined);
  const [asking, setAsking] = useState<string>();

  const ask = (personId: string) => {
    asked.current = personId;
    setAsking(personId);
  };

  useEffect(() => {
    if (Platform.OS === 'web' && openCheck && asked.current !== openCheck) ask(openCheck);
  }, [openCheck]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') leftApp.current = true;
      if (next !== 'active') return;
      refreshToday();
      if (openCheck && asked.current !== openCheck) {
        if (leftApp.current) ask(openCheck);
        else clearCheck();
      }
      leftApp.current = false;
    });
    return () => sub.remove();
  }, [openCheck, refreshToday, clearCheck]);

  useEffect(() => {
    if (!openCheck) asked.current = undefined;
  }, [openCheck]);

  return <CheckDialog personId={asking} onAnswer={() => setAsking(undefined)} />;
}

const sheet = { presentation: 'formSheet', headerShown: false, sheetGrabberVisible: true } as const;

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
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
          <Stack.Screen name="check/[id]" options={{ ...sheet, sheetAllowedDetents: [0.5, 0.92] }} />
          <Stack.Screen name="snooze/[id]" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
          <Stack.Screen name="conversation/[id]" options={{ ...sheet, sheetAllowedDetents: [0.6, 0.92] }} />
          <Stack.Screen name="prior-context/[id]" options={{ ...sheet, sheetAllowedDetents: [0.6, 0.92] }} />
          <Stack.Screen name="call/[id]" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
          <Stack.Screen name="number/[id]" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
          <Stack.Screen name="add-people" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
        </Stack>
        <UndoBar />
      </StoreProvider>
    </ThemeProvider>
  );
}
