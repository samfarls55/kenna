import { act } from 'expo-router/testing-library';

import type { Listener, Voice } from '@/voice';

/**
 * A Voice for tests. Choose whether it's available, whether permission is granted (or a
 * promise of it, to answer the prompt later), and how cleanup behaves; then speak into it with `interim` while it's listening. Like the
 * device, it settles the words with `final` once the User stops, even after `stop`.
 */
export function fakeVoice({
  available = false,
  permission = true,
  cleanUp = async (text: string) => text,
}: { available?: boolean; permission?: boolean | Promise<boolean>; cleanUp?: (text: string) => Promise<string> } = {}) {
  let listener: Listener | undefined;
  let stopped = false;

  const voice: Voice = {
    available,
    requestPermission: async () => permission,
    start: (l) => {
      listener = l;
      stopped = false;
    },
    stop: () => {
      stopped = true;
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
    listening: () => listener !== undefined && !stopped,
    interim: (transcript: string) => hear((l) => l.onInterim(transcript)),
    final: async (transcript: string) => {
      await hear((l) => l.onFinal(transcript));
      listener = undefined;
    },
    /** The phone turns out unable to listen on-device, or isn't allowed to; it ends with nothing heard. */
    unavailable: async () => {
      await hear((l) => {
        l.onFinal('');
        l.onUnavailable();
      });
      listener = undefined;
    },
  };
}
