import { act } from 'expo-router/testing-library';

import type { Listener, Voice } from '@/voice';

/**
 * A Voice for tests. Choose whether it's available, whether permission is granted, and
 * how cleanup behaves; then speak into it with `interim` and `final` while it's listening.
 */
export function fakeVoice({
  available = false,
  permission = true,
  cleanUp = async (text: string) => text,
}: { available?: boolean; permission?: boolean; cleanUp?: (text: string) => Promise<string> } = {}) {
  let listener: Listener | undefined;

  const voice: Voice = {
    available,
    requestPermission: async () => permission,
    start: (l) => {
      listener = l;
    },
    stop: () => {
      listener = undefined;
    },
    cleanUp,
  };

  const hear = async (send: (l: Listener) => void) => {
    if (!listener) throw new Error('the fake Voice is not listening');
    const l = listener;
    await act(async () => send(l));
  };

  return {
    voice,
    listening: () => listener !== undefined,
    interim: (transcript: string) => hear((l) => l.onInterim(transcript)),
    final: (transcript: string) => hear((l) => l.onFinal(transcript)),
  };
}
