import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import { renderCheck } from '@/test/render-check';

const TALKED = 'What did you talk about?';
const NEXT_TIME = 'Anything to remember for next time?';

const added = (store: ReturnType<Awaited<ReturnType<typeof renderCheck>>['store']>, before: number) =>
  store.conversations.slice(before);
const person = (store: ReturnType<Awaited<ReturnType<typeof renderCheck>>['store']>, id: string) =>
  store.people.find((p) => p.id === id)!;

test('after Yes, the Recap asks both questions and saves the answers', async () => {
  const { store } = await renderCheck('maya');
  const before = store().conversations.length;
  const prior = person(store(), 'maya').priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  expect(screen.getByRole('header', { name: TALKED })).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'She loves the new job.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));

  expect(screen.getByRole('header', { name: NEXT_TIME })).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'Ask about the team offsite.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(added(store(), before)).toEqual([expect.objectContaining({ personId: 'maya', note: 'She loves the new job.' })]);
  expect(person(store(), 'maya').priorContext).toBe(`${prior}\nAsk about the team offsite.`);
});

test('skipping both steps saves the Conversation with an empty note and leaves Prior context alone', async () => {
  const { store } = await renderCheck('maya');
  const before = store().conversations.length;
  const prior = person(store(), 'maya').priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'Never mind');
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));

  expect(added(store(), before)).toEqual([expect.objectContaining({ personId: 'maya', note: '' })]);
  expect(person(store(), 'maya').priorContext).toBe(prior);
});

test('an empty second answer leaves Prior context unchanged', async () => {
  const { store } = await renderCheck('dad');
  const prior = person(store(), 'dad').priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), '   ');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(person(store(), 'dad').priorContext).toBe(prior);
});

test('logging a Conversation opens straight on the first question and records it at Save', async () => {
  const { store } = await renderCheck('jordan', { at: '/check/jordan' });
  const before = store().conversations.length;

  expect(screen.queryByRole('button', { name: 'Yes' })).toBeNull();
  expect(screen.getByRole('header', { name: TALKED })).toBeOnTheScreen();
  expect(added(store(), before)).toEqual([]);

  await fireEvent.changeText(screen.getByLabelText(TALKED), 'Caught up on the analytics role.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(added(store(), before)).toEqual([
    expect.objectContaining({ personId: 'jordan', date: store().today, note: 'Caught up on the analytics role.' }),
  ]);
});

test('the first answer becomes the whole Prior context when there was none', async () => {
  const { store } = await renderCheck('tom', { at: '/check/tom' });

  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'Ask about the move.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(person(store(), 'tom').priorContext).toBe('Ask about the move.');
});

test('step 2 shows only the question when there is no Prior context', async () => {
  await renderCheck('tom', { at: '/check/tom' });
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));

  expect(screen.getByRole('header', { name: NEXT_TIME })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'more' })).toBeNull();
  expect(screen.queryByRole('button', { name: /edit/i })).toBeNull();
});

test('long Prior context shows three dimmed lines and expands in place', async () => {
  const { store } = await renderCheck('maya', { at: '/check/maya' });
  const prior = person(store(), 'maya').priorContext;

  // The Prior context is not on step 1, and there is no editor for it anywhere in the Recap.
  expect(screen.queryByText(prior)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  expect(screen.queryByLabelText(/prior context/i)).toBeNull();

  const preview = screen.getByText(prior);
  expect(preview).toHaveProp('numberOfLines', 3);
  await fireEvent(screen.getByTestId('prior-context-measure', { includeHiddenElements: true }), 'textLayout', {
    nativeEvent: { lines: [{}, {}, {}, {}, {}] },
  });

  await fireEvent.press(screen.getByRole('button', { name: 'more' }));
  expect(screen.getByText(prior)).not.toHaveProp('numberOfLines', 3);
  expect(screen.queryByRole('button', { name: 'more' })).toBeNull();
  expect(screen.getByRole('header', { name: NEXT_TIME })).toBeOnTheScreen();
});

test('short Prior context shows in full with no more control', async () => {
  const { store } = await renderCheck('priya', { at: '/check/priya' });
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));

  await fireEvent(screen.getByTestId('prior-context-measure', { includeHiddenElements: true }), 'textLayout', { nativeEvent: { lines: [{}] } });

  expect(screen.getByText(person(store(), 'priya').priorContext)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'more' })).toBeNull();
});

test('editing a past Conversation is still a plain note editor', async () => {
  const { store } = await renderCheck('maya', { at: '/conversation/c1' });

  expect(screen.queryByText(TALKED)).toBeNull();
  await fireEvent.changeText(screen.getByLabelText(/Note about Maya/), 'Corrected note.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(store().conversations.find((c) => c.id === 'c1')?.note).toBe('Corrected note.');
});

// Swiping the sheet down takes it off the screen without Save.
const close = () => act(() => router.replace('/'));

test('closing after step 1 keeps answer 1 as the note', async () => {
  const { store } = await renderCheck('maya');
  const before = store().conversations.length;
  const prior = person(store(), 'maya').priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'She loves the new job.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await close();

  expect(screen.queryByRole('header', { name: NEXT_TIME })).toBeNull();
  expect(added(store(), before)).toEqual([expect.objectContaining({ personId: 'maya', note: 'She loves the new job.' })]);
  expect(person(store(), 'maya').priorContext).toBe(prior);
});

test('closing during step 2 keeps both answers typed so far', async () => {
  const { store } = await renderCheck('maya');
  const before = store().conversations.length;
  const prior = person(store(), 'maya').priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'She loves the new job.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'Ask about the team offsite.');
  await close();

  expect(added(store(), before)).toEqual([expect.objectContaining({ personId: 'maya', note: 'She loves the new job.' })]);
  expect(person(store(), 'maya').priorContext).toBe(`${prior}\nAsk about the team offsite.`);
});

test('log mode closed with no answers records no Conversation', async () => {
  const { store } = await renderCheck('jordan', { at: '/check/jordan' });
  const before = store().conversations.length;

  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await close();

  expect(added(store(), before)).toEqual([]);
});

test('log mode closed with one answer records the Conversation and keeps the answer', async () => {
  const { store } = await renderCheck('jordan', { at: '/check/jordan' });
  const before = store().conversations.length;
  const prior = person(store(), 'jordan').priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'Ask about the analytics role.');
  await close();

  expect(added(store(), before)).toEqual([expect.objectContaining({ personId: 'jordan', date: store().today, note: '' })]);
  expect(person(store(), 'jordan').priorContext).toBe(`${prior}\nAsk about the analytics role.`);
});

test('undo after a Recap removes the Conversation and restores the earlier Prior context', async () => {
  const { store } = await renderCheck('maya');
  const before = store().conversations.length;
  const prior = person(store(), 'maya').priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'She loves the new job.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'Ask about the team offsite.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await act(() => store().undo());

  expect(added(store(), before)).toEqual([]);
  expect(person(store(), 'maya').priorContext).toBe(prior);
});
