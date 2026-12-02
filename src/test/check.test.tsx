import { fireEvent, screen } from 'expo-router/testing-library';

import { renderCheck } from '@/test/render-check';

test('answering Yes records today’s Conversation for the Person', async () => {
  const { store } = await renderCheck('maya');
  const before = store().conversations.length;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));

  expect(screen.getByText('What did you talk about?')).toBeOnTheScreen();
  const added = store().conversations.slice(before);
  expect(added).toEqual([expect.objectContaining({ personId: 'maya', date: store().today })]);
});
