import { router } from 'expo-router';
import { Alert, Linking, Platform } from 'react-native';

import type { Person } from '@/domain/people';
import { useStore } from '@/store';

export type CallKind = 'phone' | 'facetime-audio' | 'facetime';

const SCHEME: Record<CallKind, string> = { phone: 'tel', 'facetime-audio': 'facetime-audio', facetime: 'facetime' };

/**
 * Start a call through iOS (phone, FaceTime Audio, or FaceTime Video). Once iOS
 * starts it, open a Conversation check; CheckWatcher asks it when Kenna is back in
 * front. On web, the check opens right away. If iOS can't start the call, nothing
 * is asked; the User can log the Conversation instead.
 */
export function useCall() {
  const { startCheck } = useStore();
  return async (person: Person, kind: CallKind = 'phone') => {
    if (Platform.OS !== 'ios') return startCheck(person.id);
    const url = `${SCHEME[kind]}:${person.phone}`;
    if (await Linking.canOpenURL(url).catch(() => false)) {
      // openURL resolves when the User confirms the iOS call prompt, and rejects on Cancel.
      const started = await Linking.openURL(url).then(
        () => true,
        () => false,
      );
      if (started) startCheck(person.id);
      return;
    }
    Alert.alert("Couldn't start the call", undefined, [
      { text: 'OK', style: 'cancel' },
      { text: 'Log a Conversation', onPress: () => router.push({ pathname: '/check/[id]', params: { id: person.id } }) },
    ]);
  };
}
