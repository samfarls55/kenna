import { router } from 'expo-router';
import { Alert, Linking, Platform } from 'react-native';

import type { Person } from '@/domain/people';
import { useStore } from '@/store';

export type CallKind = 'phone' | 'facetime-audio' | 'facetime';

const SCHEME: Record<CallKind, string> = { phone: 'tel', 'facetime-audio': 'facetime-audio', facetime: 'facetime' };

/**
 * Start a call through iOS (phone, FaceTime Audio, or FaceTime Video) and open a
 * Conversation check. CheckWatcher asks it when the app comes back to the
 * foreground, or right away on web. If iOS can't start the call, nothing is asked;
 * the User can log the Conversation instead.
 */
export function useCall() {
  const { startCheck, clearCheck } = useStore();
  return async (person: Person, kind: CallKind = 'phone') => {
    startCheck(person.id);
    if (Platform.OS !== 'ios') return;
    const url = `${SCHEME[kind]}:${person.phone}`;
    if (await Linking.canOpenURL(url)) {
      // Cancelling the iOS call prompt rejects; CheckWatcher drops the check when Kenna comes back.
      await Linking.openURL(url).catch(() => undefined);
      return;
    }
    clearCheck();
    Alert.alert("Couldn't start the call", undefined, [
      { text: 'OK', style: 'cancel' },
      { text: 'Log a Conversation', onPress: () => router.push({ pathname: '/check/[id]', params: { id: person.id } }) },
    ]);
  };
}
