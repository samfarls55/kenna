import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { useState } from 'react';

import CheckSheet from '@/app/check/[id]';
import { CheckDialog } from '@/components/check-dialog';
import { StoreProvider, useStore } from '@/store';

type Store = ReturnType<typeof useStore>;

/**
 * Renders the Conversation check ("Did you talk to …?") for a sample Person inside the
 * real store, with the real check sheet route behind it. `store()` reads the live store,
 * so tests assert on Conversations and Prior context, not on components.
 */
export async function renderCheck(personId: string) {
  let latest: Store | undefined;

  function StoreProbe() {
    latest = useStore();
    return null;
  }

  function Layout() {
    const [asking, setAsking] = useState<string | undefined>(personId);
    return (
      <StoreProvider>
        <StoreProbe />
        <CheckDialog personId={asking} onAnswer={() => setAsking(undefined)} />
        <Slot />
      </StoreProvider>
    );
  }

  const result = await renderRouter({
    _layout: Layout,
    index: () => null,
    'check/[id]': CheckSheet,
  });

  return {
    ...result,
    store: () => {
      if (!latest) throw new Error('store not rendered');
      return latest;
    },
  };
}
