import { Slot } from 'expo-router';
import { act, renderRouter } from 'expo-router/testing-library';

import { StoreProvider, useStore } from '@/store';

let store: ReturnType<typeof useStore>;

function StoreProbe() {
  store = useStore();
  return null;
}

test("a Recap's late cleanup leaves a note the User already edited", async () => {
  await renderRouter({
    _layout: () => (
      <StoreProvider>
        <StoreProbe />
        <Slot />
      </StoreProvider>
    ),
    index: () => null,
  });

  let id!: string;
  await act(() => {
    id = store.confirmConversation('maya');
  });
  await act(() => store.editConversation(id, 'Fixed it myself'));
  await act(() => store.saveRecap(id, '', 'Ask about the offsite'));

  expect(store.conversations.find((c) => c.id === id)!.note).toBe('Fixed it myself');
  expect(store.people.find((p) => p.id === 'maya')!.priorContext).toMatch(/Ask about the offsite$/);
});
