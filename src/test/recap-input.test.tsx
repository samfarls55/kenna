import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { TextInput } from 'react-native';

import * as storeModule from '@/store';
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

test('tapping the mic talks into the answer, and tapping it again adds to the end', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  expect(talk.listening()).toBe(true);
  await talk.interim('Caught up on');
  expect(screen.getByLabelText(TALKED)).toHaveDisplayValue('Caught up on');
  await fireEvent.press(screen.getByRole('button', { name: 'Stop talking' }));
  expect(talk.listening()).toBe(false);
  await talk.final('Caught up on the analytics role.');
  expect(screen.getByLabelText(TALKED)).toHaveDisplayValue('Caught up on the analytics role.');

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.interim('Starts in');
  expect(screen.getByLabelText(TALKED)).toHaveDisplayValue('Caught up on the analytics role. Starts in');
  await fireEvent.press(screen.getByRole('button', { name: 'Stop talking' }));
  await talk.final('Starts in March.');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(store().conversations.at(-1)).toEqual(
    expect.objectContaining({ personId: 'jordan', note: 'Caught up on the analytics role. Starts in March.' }),
  );
});

test('an edited transcript is what gets saved', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });
  const prior = store().people.find((p) => p.id === 'jordan')!.priorContext;

  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Stop talking' }));
  await talk.final('Ask how Marco is settling in.');
  await fireEvent.changeText(screen.getByLabelText(NEXT_TIME), 'Ask how Marko is settling in.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(store().people.find((p) => p.id === 'jordan')!.priorContext).toBe(`${prior}\nAsk how Marko is settling in.`);
});

test('denied permission switches the Recap to the keyboard, and the next Recap stays there', async () => {
  const talk = fakeVoice({ available: true, permission: false });
  await renderCheck('maya', { voice: talk.voice });
  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  expect(talk.listening()).toBe(false);
  expect(screen.queryByRole('button', { name: 'Start talking' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Talk instead' })).toBeOnTheScreen();
  expect(focus).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));

  await act(() => router.push('/check/jordan'));
  expect(screen.queryByRole('button', { name: 'Start talking' })).toBeNull();
  expect(screen.getByLabelText(TALKED)).toHaveProp('autoFocus', true);
});

test('when the phone can’t listen on-device after all, the Recap moves to the keyboard and stays there', async () => {
  const talk = fakeVoice({ available: true });
  await renderCheck('maya', { voice: talk.voice });
  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.unavailable();
  expect(screen.queryByRole('button', { name: 'Start talking' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Talk instead' })).toBeOnTheScreen();
  expect(focus).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));

  await act(() => router.push('/check/jordan'));
  expect(screen.queryByRole('button', { name: 'Start talking' })).toBeNull();
});

test('Next while talking keeps the last words the phone settles', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.interim('Caught up on');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  expect(talk.listening()).toBe(false);
  await talk.final('Caught up on the analytics role.');
  expect(screen.getByRole('header', { name: NEXT_TIME })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(store().conversations.at(-1)).toEqual(
    expect.objectContaining({ personId: 'jordan', note: 'Caught up on the analytics role.' }),
  );
});

test('switching to the keyboard while talking keeps the last words and opens the keyboard', async () => {
  const talk = fakeVoice({ available: true });
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.interim('Caught up on');
  await fireEvent.press(screen.getByRole('button', { name: 'Type instead' }));
  await talk.final('Caught up on the analytics role.');

  expect(screen.getByLabelText(TALKED)).toHaveDisplayValue('Caught up on the analytics role.');
  expect(focus).toHaveBeenCalledTimes(1);
});

test('closing the sheet while talking saves the last words the phone settles', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });
  const before = store().conversations.length;

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.interim('Caught up on');
  await act(() => router.replace('/'));
  await talk.final('Caught up on the analytics role.');

  expect(store().conversations.slice(before)).toEqual([
    expect.objectContaining({ personId: 'jordan', note: 'Caught up on the analytics role.' }),
  ]);
});

test('closing the sheet while Next waits for the last words saves them once', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });
  const before = store().conversations.length;

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.interim('Caught up on');
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await act(() => router.replace('/'));
  await talk.final('Caught up on the analytics role.');

  expect(store().conversations.slice(before)).toEqual([
    expect.objectContaining({ personId: 'jordan', note: 'Caught up on the analytics role.' }),
  ]);
});

test('permission granted after the User moved on to the next step doesn’t start listening', async () => {
  let grant!: (granted: boolean) => void;
  const talk = fakeVoice({ available: true, permission: new Promise((resolve) => (grant = resolve)) });
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // The press waits on the permission prompt. Its act() closes a couple of microtasks
  // later (timers don't run once the Recap has rendered), so let it before going on.
  const pressed = fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await Promise.resolve();
  await Promise.resolve();
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await act(async () => grant(true));
  await pressed;

  expect(talk.listening()).toBe(false);
  expect(screen.getByRole('button', { name: 'Start talking' })).toBeOnTheScreen();
});

test('permission granted after the sheet closed doesn’t start listening', async () => {
  let grant!: (granted: boolean) => void;
  const talk = fakeVoice({ available: true, permission: new Promise((resolve) => (grant = resolve)) });
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // The press waits on the permission prompt. Its act() closes a couple of microtasks
  // later (timers don't run once the Recap has rendered), so let it before going on.
  const pressed = fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await Promise.resolve();
  await Promise.resolve();
  await act(() => router.replace('/'));
  await act(async () => grant(true));
  await pressed;

  expect(talk.listening()).toBe(false);
});

test('permission granted after switching to the keyboard doesn’t start listening, even once back in voice mode', async () => {
  let grant!: (granted: boolean) => void;
  const talk = fakeVoice({ available: true, permission: new Promise((resolve) => (grant = resolve)) });
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // The press waits on the permission prompt. Its act() closes a couple of microtasks
  // later (timers don't run once the Recap has rendered), so let it before going on.
  const pressed = fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await Promise.resolve();
  await Promise.resolve();
  await fireEvent.press(screen.getByRole('button', { name: 'Type instead' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Talk instead' }));
  await act(async () => grant(true));
  await pressed;

  expect(talk.listening()).toBe(false);
  expect(screen.getByRole('button', { name: 'Start talking' })).toBeOnTheScreen();
});

test('switching back to talking puts the keyboard away', async () => {
  const blur = (TextInput as unknown as { prototype: { blur: jest.Mock } }).prototype.blur;
  await renderCheck('jordan', { at: '/check/jordan', voice: fakeVoice({ available: true }).voice });

  await fireEvent.press(screen.getByRole('button', { name: 'Type instead' }));
  blur.mockClear();
  await fireEvent.press(screen.getByRole('button', { name: 'Talk instead' }));

  expect(blur).toHaveBeenCalled();
});

test('a second tap on Save, while the first waits for the last words, records one Conversation', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });
  const before = store().conversations.length;

  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await talk.final('Ask about the analytics role.');

  expect(store().conversations.slice(before)).toHaveLength(1);
});

test('Save while talking, then closing the sheet before the last words settle, leaves the screen underneath alone', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('jordan', { at: '/conversation/c1', voice: talk.voice });
  await act(() => router.push('/check/jordan'));
  const before = store().conversations.length;

  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.interim('Ask about');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await act(() => router.back());
  await talk.final('Ask about the analytics role.');

  expect(screen).toHavePathname('/conversation/c1');
  expect(store().conversations.slice(before)).toHaveLength(1);
});

test('a permission request that fails counts as a no and moves the Recap to the keyboard', async () => {
  const talk = fakeVoice({ available: true });
  talk.voice.requestPermission = () => Promise.reject(new Error('The prompt failed'));
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));

  expect(screen.getByRole('button', { name: 'Talk instead' })).toBeOnTheScreen();
  expect(talk.listening()).toBe(false);
});

test('a second tap on the mic while the permission prompt is up starts listening once', async () => {
  let grant!: (granted: boolean) => void;
  const talk = fakeVoice({ available: true, permission: new Promise((resolve) => (grant = resolve)) });
  const start = jest.spyOn(talk.voice, 'start');
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // The press waits on the permission prompt. Its act() closes a couple of microtasks
  // later (timers don't run once the Recap has rendered), so let it before going on.
  const pressed = fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await Promise.resolve();
  await Promise.resolve();
  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await act(async () => grant(true));
  await pressed;

  expect(start).toHaveBeenCalledTimes(1);
  expect(talk.listening()).toBe(true);
});

test('a second tap on the mic before the screen shows it on leaves it on, with its words and Stop', async () => {
  const talk = fakeVoice({ available: true });
  const start = jest.spyOn(talk.voice, 'start');
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // React holds its commits until the outer act() ends, so the second tap reaches the mic as first shown.
  const mic = screen.getByRole('button', { name: 'Start talking' });
  await act(async () => {
    await fireEvent.press(mic);
    await fireEvent.press(mic);
  });

  expect(start).toHaveBeenCalledTimes(1);
  await talk.interim('Caught up on');
  await fireEvent.press(screen.getByRole('button', { name: 'Stop talking' }));
  expect(talk.listening()).toBe(false);
  await talk.final('Caught up on the analytics role.');
  expect(screen.getByLabelText(TALKED)).toHaveDisplayValue('Caught up on the analytics role.');
});

test('a tap on the mic as the keyboard takes its place doesn’t start listening', async () => {
  let grant!: (granted: boolean) => void;
  const talk = fakeVoice({ available: true, permission: new Promise((resolve) => (grant = resolve)) });
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // React holds its commits until the outer act() ends, so the mic is still there for the second tap.
  const mic = screen.getByRole('button', { name: 'Start talking' });
  let pressed!: Promise<void>;
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Type instead' }));
    pressed = fireEvent.press(mic);
    await Promise.resolve();
  });
  await act(async () => grant(true));
  await pressed;

  expect(screen.getByRole('button', { name: 'Talk instead' })).toBeOnTheScreen();
  expect(talk.listening()).toBe(false);
});

test.each([
  ['Type instead', 'Talk instead'],
  ['Next', 'Save'],
  ['Skip', 'Save'],
])('a tap on the mic just after %s, with the microphone already allowed, doesn’t start listening', async (action, shown) => {
  const talk = fakeVoice({ available: true });
  const start = jest.spyOn(talk.voice, 'start');
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // React holds its commits until the outer act() ends, so the mic is still there, and allowed, for the second tap.
  const mic = screen.getByRole('button', { name: 'Start talking' });
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: action }));
    await fireEvent.press(mic);
  });

  expect(screen.getByRole('button', { name: shown })).toBeOnTheScreen();
  expect(start).not.toHaveBeenCalled();
});

test('a tap on the mic just after a no, as the keyboard takes its place, doesn’t start listening', async () => {
  const talk = fakeVoice({ available: true });
  const start = jest.spyOn(talk.voice, 'start');
  talk.voice.requestPermission = jest.fn(async () => true).mockResolvedValueOnce(false);
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // React holds its commits until the outer act() ends, so the mic is still there for the second tap.
  const mic = screen.getByRole('button', { name: 'Start talking' });
  await act(async () => {
    await fireEvent.press(mic);
    await fireEvent.press(mic);
  });

  expect(screen.getByRole('button', { name: 'Talk instead' })).toBeOnTheScreen();
  expect(start).not.toHaveBeenCalled();
});

test('a tap on the mic just after the phone turns out unable to listen doesn’t start it again', async () => {
  const talk = fakeVoice({ available: true });
  const start = jest.spyOn(talk.voice, 'start');
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  // React holds its commits until the outer act() ends, so the mic is still there, not yet on, for the second tap.
  const mic = screen.getByRole('button', { name: 'Start talking' });
  await act(async () => {
    await fireEvent.press(mic);
    await talk.unavailable();
    await fireEvent.press(mic);
  });

  expect(screen.getByRole('button', { name: 'Talk instead' })).toBeOnTheScreen();
  expect(start).toHaveBeenCalledTimes(1);
});

test('a render before the keyboard takes the mic’s place doesn’t let it start', async () => {
  const talk = fakeVoice({ available: true });
  const start = jest.spyOn(talk.voice, 'start');
  // React can show other changes before the switch to the keyboard; this holds the switch back until then.
  const { useStore } = storeModule;
  let switchMode!: () => void;
  const held = jest.spyOn(storeModule, 'useStore').mockImplementation(() => {
    const store = useStore();
    return { ...store, setInputMode: (mode) => (switchMode = () => store.setInputMode(mode)) };
  });
  await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  await fireEvent.press(screen.getByRole('button', { name: 'Type instead' }));
  await fireEvent.changeText(screen.getByLabelText(TALKED), 'Caught up');
  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  expect(start).not.toHaveBeenCalled();

  await act(async () => switchMode());
  await fireEvent.press(screen.getByRole('button', { name: 'Talk instead' }));
  await act(async () => switchMode());
  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  expect(start).toHaveBeenCalledTimes(1);
  held.mockRestore();
});

test('Next, tapped as the last words land but before the screen shows them, keeps them', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('jordan', { at: '/check/jordan', voice: talk.voice });

  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.interim('Caught up on');
  await fireEvent.press(screen.getByRole('button', { name: 'Stop talking' }));
  // React holds its commits until the outer act() ends, so Next is tapped with the words so far on screen.
  const next = screen.getByRole('button', { name: 'Next' });
  await act(async () => {
    await talk.final('Caught up on the analytics role.');
    await fireEvent.press(next);
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(store().conversations.at(-1)).toEqual(
    expect.objectContaining({ personId: 'jordan', note: 'Caught up on the analytics role.' }),
  );
});

test('Skip while talking, then closing the sheet before the last words settle, keeps nothing of the skipped answer', async () => {
  const talk = fakeVoice({ available: true });
  const { store } = await renderCheck('maya', { voice: talk.voice });
  const before = store().conversations.length;

  await fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start talking' }));
  await talk.interim('Never mind');
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  await act(() => router.replace('/'));
  await talk.final('Never mind.');

  expect(store().conversations.slice(before)).toEqual([expect.objectContaining({ personId: 'maya', note: '' })]);
});
