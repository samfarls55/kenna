import { router, Slot } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';

import { UndoBar } from '@/components/undo-bar';
import { StoreProvider, useStore } from '@/store';

let store: ReturnType<typeof useStore>;

function StoreProbe() {
  store = useStore();
  return null;
}

function Layout() {
  return (
    <StoreProvider>
      <StoreProbe />
      <Slot />
      <UndoBar />
    </StoreProvider>
  );
}

test('the same Snooze again, from another screen, keeps its Undo', async () => {
  await renderRouter({ _layout: Layout, index: () => null, 'person/[id]': () => null });
  const until = '2026-12-01';

  await act(() => store.snooze('maya', until));
  await act(() => store.undo());
  await act(() => router.push('/person/maya'));
  await act(() => store.snooze('maya', until));

  expect(screen.getByRole('button', { name: /Undo snoozing/ })).toBeTruthy();
});
