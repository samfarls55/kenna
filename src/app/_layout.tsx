import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { UndoBar } from '@/components/undo-bar';
import { StoreProvider, useStore } from '@/store';

// After a call started from Kenna, ask once whether the Conversation happened.
// Only a real trip out of the app counts, so cancelling the iOS call prompt
// (inactive -> active) doesn't trigger it.
function CheckWatcher() {
  const { openCheck, refreshToday } = useStore();
  const leftApp = useRef(false);
  const asked = useRef<string | undefined>(undefined);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') leftApp.current = true;
      if (next !== 'active') return;
      refreshToday();
      if (openCheck && leftApp.current && asked.current !== openCheck) {
        asked.current = openCheck;
        router.push(`/check/${openCheck}`);
      }
      leftApp.current = false;
    });
    return () => sub.remove();
  }, [openCheck, refreshToday]);

  useEffect(() => {
    if (!openCheck) asked.current = undefined;
  }, [openCheck]);

  return null;
}

const sheet = { presentation: 'formSheet', headerShown: false, sheetGrabberVisible: true } as const;

export default function RootLayout() {
  return (
    <StoreProvider>
      {/* Screens use the default light navigation colors until the new design lands. */}
      <StatusBar style="dark" />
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
  );
}
