import { usePathname, useSegments } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { callName, dayDate } from '@/domain/people';
import { useStore } from '@/store';

const SHOW_MS = 8000;

/**
 * "Saved Maya Chen · Undo" or "Snoozed Maya Chen until Mon, Nov 23 · Undo" once the
 * sheet that did it has closed, below the screens at the bottom of the window. It
 * times out, except under VoiceOver, where reaching Undo takes longer than any fixed
 * time (WCAG 2.2.1): there it stays until the screen changes, the next Save or
 * Snooze replaces it, or the escape gesture.
 */
export function UndoBar() {
  const { undoable, people, undo, dismissUndo } = useStore();
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const pathname = usePathname();
  const [screenReader, setScreenReader] = useState(false);
  // The screen the bar landed on; leaving it dismisses the bar.
  const landed = useRef<{ for: string | undefined; path: string } | undefined>(undefined);
  // A Save is recorded at "Yes" and a Snooze at its choice, while their sheet is still open.
  // Wait until it has closed so the bar, and its time, land on the screen underneath.
  const inSheet = segments[0] === 'check' || segments[0] === 'snooze';
  const person = undoable && people.find((p) => p.id === undoable.personId);
  const name = person ? callName(person.name) : '';
  // One Save or Snooze, however often the store rewrites it (a Recap's cleanup lands after the sheet closes).
  const shown = !undoable ? undefined : undoable.kind === 'saved' ? undoable.conversationId : `${undoable.personId}:${undoable.until}`;
  const message = !undoable
    ? ''
    : undoable.kind === 'saved'
      ? `Saved ${name}`
      : `Snoozed ${name} until ${dayDate(undoable.until)}`;

  useEffect(() => {
    // react-native-web always reports a screen reader; the web preview should time out like a sighted iPhone.
    if (Platform.OS === 'web') return;
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Once the bar is gone, forget where it landed: the same Snooze again is a new one.
    if (!undoable) landed.current = undefined;
    if (!undoable || inSheet) return;
    if (!landed.current || landed.current.for !== shown) landed.current = { for: shown, path: pathname };
    else if (landed.current.path !== pathname) dismissUndo();
    // dismissUndo only calls setState, so a stale copy is fine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, inSheet, pathname]);

  useEffect(() => {
    if (!undoable || inSheet) return;
    AccessibilityInfo.announceForAccessibility(`${message}. Undo is at the bottom of the screen.`);
    // Announce once per Save or Snooze, not again when the message's inputs change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, inSheet]);

  useEffect(() => {
    if (!undoable || inSheet || screenReader) return;
    const timer = setTimeout(dismissUndo, SHOW_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, inSheet, screenReader]);

  if (!undoable || inSheet) return null;

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 8 }]} onAccessibilityEscape={dismissUndo}>
      <Text style={styles.text}>{message}</Text>
      <Button
        label="Undo"
        onPress={undo}
        accessibilityLabel={undoable.kind === 'saved' ? `Undo saving the Conversation with ${name}` : `Undo snoozing ${name}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, paddingHorizontal: 16 },
  text: { flex: 1 },
});
