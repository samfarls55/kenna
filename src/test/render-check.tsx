import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { useState } from 'react';

import CheckSheet from '@/app/check/[id]';
import ConversationSheet from '@/app/conversation/[id]';
import { CheckDialog } from '@/components/check-dialog';
import { UndoBar } from '@/components/undo-bar';
import { StoreProvider, useStore } from '@/store';
import { fakeVoice } from '@/test/fake-voice';
import { VoiceProvider, type Voice } from '@/voice';

type Store = ReturnType<typeof useStore>;

/**
 * Renders the Conversation check ("Did you talk to …?") for a sample Person inside the
 * real store, with the real check and Conversation sheet routes behind it. `store()` reads
 * the live store, so tests assert on Conversations and Prior context, not on components.
 *
 * With `at`, nothing asks: the router opens straight on that URL, such as `/check/<id>`
 * to log a Conversation the way the Person screen does.
 *
 * `voice` swaps in a fake Voice (`fakeVoice()` in `src/test/fake-voice.ts`); by default it's
 * unavailable, as in Expo Go.
 */
export async function renderCheck(
  personId: string,
  { at, voice = fakeVoice().voice }: { at?: string; voice?: Voice } = {},
) {
  let latest: Store | undefined;

  function StoreProbe() {
    latest = useStore();
    return null;
  }

  function Layout() {
    const [asking, setAsking] = useState<string | undefined>(at ? undefined : personId);
    return (
      <VoiceProvider value={voice}>
        <StoreProvider>
          <StoreProbe />
          <CheckDialog personId={asking} onAnswer={() => setAsking(undefined)} />
          <Slot />
          <UndoBar />
        </StoreProvider>
      </VoiceProvider>
    );
  }

  const result = await renderRouter({
    _layout: Layout,
    index: () => null,
    'check/[id]': CheckSheet,
    'conversation/[id]': ConversationSheet,
  }, { initialUrl: at });

  return {
    ...result,
    store: () => {
      if (!latest) throw new Error('store not rendered');
      return latest;
    },
  };
}
