import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { TextInput } from 'react-native';

import { fakeVoice } from '@/test/fake-voice';
import { renderCheck } from '@/test/render-check';

const TALKED = 'What did you talk about?';
const NEXT_TIME = 'Anything to remember for next time?';

// The test renderer has no keyboard; React Native's mock TextInput records focus() calls instead.
const focus = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus;
beforeEach(() => focus.mockClear());

test('the first Recap opens in voice mode, with a mic and a keyboard toggle on each step', async () => {
  await renderCheck('maya');
  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));

  expect(screen.getByRole('header', { name: TALKED })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Start talking' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Type instead' })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByRole('header', { name: NEXT_TIME })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Start talking' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Type instead' })).toBeOnTheScreen();
});

test('without on-device voice, the mic opens the keyboard on the answer and saves what was dictated as is', async () => {
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: fakeVoice({ available: false }).voice });
  expect(focus).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  expect(focus).toHaveBeenCalledTimes(1);

  // The keyboard's dictation key types straight into the field, filler and all.
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'Um, so, caught up on the analytics role.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  expect(focus).toHaveBeenCalledTimes(2);
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(store().conversations.at(-1)).toEqual(
    expect.objectContaining({ personId: 'jordan', note: 'Um, so, caught up on the analytics role.' }),
  );
});

test('the next Recap opens in whichever mode the User switched to last', async () => {
  await renderCheck('maya');
  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Type instead' }));

  expect(screen.queryByRole('button', { name: 'Start talking' })).toBeNull();
  expect(screen.getByLabelText(TALKED)).toHaveProp('autoFocus', true);
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));

  await act(() => router.push('/check/jordan'));
  expect(screen.getByRole('header', { name: TALKED })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Start talking' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Talk instead' }));
  expect(screen.getByRole('button', { name: 'Start talking' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));

  await act(() => router.push('/check/priya'));
  expect(screen.getByRole('button', { name: 'Start talking' })).toBeOnTheScreen();
  expect(screen.getByLabelText(TALKED)).toHaveProp('autoFocus', false);
});
