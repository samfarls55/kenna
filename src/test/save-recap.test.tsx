import { Slot } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { StoreProvider, useStore } from '@/store';
import { renderCheck } from '@/test/render-check';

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

test("saving the note editor untouched keeps a Recap's cleanup that landed meanwhile", async () => {
  const { store: live } = await renderCheck('maya', { at: '/conversation/c1' });
  const opened = live().conversations.find((c) => c.id === 'c1')!.note;

  await act(() => live().editConversation('c1', `${opened} (cleaned)`));
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(live().conversations.find((c) => c.id === 'c1')!.note).toBe(`${opened} (cleaned)`);
});
