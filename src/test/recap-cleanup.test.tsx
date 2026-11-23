import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import { fakeVoice } from '@/test/fake-voice';
import { renderCheck } from '@/test/render-check';

const TALKED = 'What did you talk about?';
const NEXT_TIME = 'Anything to remember for next time?';

// Stands in for the on-device model: a known tidy-up the tests can predict.
const tidy = async (text: string) => text.replace(/^um, /i, '').replace(/^./, (c) => c.toUpperCase());

test('saving a Recap cleans up the note and the Prior context addition, keeping no original', async () => {
  const { store } = await renderCheck('maya', { voice: fakeVoice({ cleanUp: tidy }).voice });
  const before = store().conversations.length;
  const prior = store().people.find((p) => p.id === 'maya')!.priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'um, she loves the new job.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'um, ask about the team offsite.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(store().conversations.slice(before)).toEqual([
    expect.objectContaining({ personId: 'maya', note: 'She loves the new job.' }),
  ]);
  expect(store().people.find((p) => p.id === 'maya')!.priorContext).toBe(`${prior}\nAsk about the team offsite.`);
});

test('a failed cleanup saves both answers as the User left them', async () => {
  const failing = fakeVoice({ cleanUp: async () => Promise.reject(new Error('model busy')) });
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: failing.voice });
  const before = store().conversations.length;
  const prior = store().people.find((p) => p.id === 'jordan')!.priorContext;

  await fireEvent.changeText(screen.getByLabelText(TALKED), 'um, caught up on the analytics role.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'um, ask how the interview went.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(store().conversations.slice(before)).toEqual([
    expect.objectContaining({ personId: 'jordan', note: 'um, caught up on the analytics role.' }),
  ]);
  expect(store().people.find((p) => p.id === 'jordan')!.priorContext).toBe(`${prior}\num, ask how the interview went.`);
});

test('closing partway still saves the cleaned-up answer', async () => {
  const { store } = await renderCheck('maya', { voice: fakeVoice({ cleanUp: tidy }).voice });
  const before = store().conversations.length;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'um, she loves the new job.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await act(() => router.replace('/'));

  expect(store().conversations.slice(before)).toEqual([
    expect.objectContaining({ personId: 'maya', note: 'She loves the new job.' }),
  ]);
});

test('undoing a Save before cleanup finishes leaves nothing behind', async () => {
  let finish!: () => void;
  const done = new Promise<void>((resolve) => (finish = resolve));
  const { store } = await renderCheck('maya', { voice: fakeVoice({ cleanUp: async (text) => (await done, tidy(text)) }).voice });
  const before = store().conversations.length;
  const prior = store().people.find((p) => p.id === 'maya')!.priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'um, she loves the new job.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'um, ask about the team offsite.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await act(() => store().undo());
  await act(async () => finish());

  expect(store().conversations.slice(before)).toEqual([]);
  expect(store().people.find((p) => p.id === 'maya')!.priorContext).toBe(prior);
});
