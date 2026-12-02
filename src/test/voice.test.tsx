import { renderHook } from 'expo-router/testing-library';

import type { Listener } from '@/voice';

// Stands in for expo-speech-recognition's native module, the way the development build has it
// once patched: each start is a session that sends its results and errors and then one `end`,
// whenever and however often it's stopped, and a stop with no session sends nothing.
const mockRecognizer = {
  handlers: {} as Record<string, (event: unknown) => void>,
  session: undefined as 'listening' | 'stopping' | undefined,
  supportsOnDeviceRecognition: jest.fn(() => true),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestMicrophonePermissionsAsync: jest.fn(async () => ({ granted: true })),
  start: jest.fn(() => {
    mockRecognizer.session = 'listening';
  }),
  stop: jest.fn(() => {
    if (mockRecognizer.session) mockRecognizer.session = 'stopping';
  }),
  addListener: jest.fn((event: string, handler: (event: unknown) => void) => {
    mockRecognizer.handlers[event] = handler;
    return { remove: () => delete mockRecognizer.handlers[event] };
  }),
  emit: (event: string, payload?: unknown) => mockRecognizer.handlers[event]?.(payload),
  // The mic is off and the session over: after a stop, an error, or iOS ending it.
  end: () => {
    if (!mockRecognizer.session) return;
    mockRecognizer.session = undefined;
    mockRecognizer.emit('end');
  },
};

jest.mock('expo', () => ({
  ...jest.requireActual('expo'),
  requireOptionalNativeModule: (name: string) => (name === 'ExpoSpeechRecognition' ? mockRecognizer : null),
}));

// The phone's own language and region, which `supportsOnDeviceRecognition()` checks against.
jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
  ...new Intl.DateTimeFormat().resolvedOptions(),
  locale: 'en-GB',
});

const deviceVoice = async () => {
  const { useVoice } = require('@/voice') as typeof import('@/voice');
  const { result } = await renderHook(() => useVoice());
  return result.current;
};

// The adapter keeps one native recognizer across tests, so native ends whatever a test left running.
afterEach(() => {
  mockRecognizer.end();
  jest.clearAllMocks();
});

const listener = (): Listener & { [K in keyof Listener]: jest.Mock } => ({
  onInterim: jest.fn(),
  onFinal: jest.fn(),
  onUnavailable: jest.fn(),
});

test('listens on-device in the phone’s own language, the one checked for on-device support', async () => {
  const voice = await deviceVoice();
  voice.start(listener());

  expect(mockRecognizer.start).toHaveBeenCalledWith(
    expect.objectContaining({ lang: 'en-GB', requiresOnDeviceRecognition: true }),
  );
});

test('asks for the microphone only, since on-device recognition needs no speech permission', async () => {
  const voice = await deviceVoice();

  expect(await voice.requestPermission()).toBe(true);
  expect(mockRecognizer.requestMicrophonePermissionsAsync).toHaveBeenCalled();
  expect(mockRecognizer.requestPermissionsAsync).not.toHaveBeenCalled();
});

test('an error meaning the phone can’t listen on-device says so once the session ends', async () => {
  const voice = await deviceVoice();
  const l = listener();
  voice.start(l);

  mockRecognizer.emit('result', { isFinal: false, results: [{ transcript: 'Caught up' }] });
  mockRecognizer.emit('error', { error: 'service-not-allowed', message: '' });
  expect(l.onFinal).not.toHaveBeenCalled();
  expect(l.onUnavailable).not.toHaveBeenCalled();

  mockRecognizer.end();
  expect(l.onFinal).toHaveBeenCalledTimes(1);
  expect(l.onFinal).toHaveBeenCalledWith('Caught up');
  expect(l.onUnavailable).toHaveBeenCalledTimes(1);
});

// What native start sends, before the mic opens, for a language Apple's recognizer doesn't have.
test('a language the phone can’t recognise ends listening and says so', async () => {
  const voice = await deviceVoice();
  const l = listener();
  voice.start(l);

  mockRecognizer.emit('error', { error: 'language-not-supported', message: '' });
  mockRecognizer.end();

  expect(l.onFinal).toHaveBeenCalledTimes(1);
  expect(l.onUnavailable).toHaveBeenCalledTimes(1);
});

test('an ordinary error, like hearing nothing, just ends listening', async () => {
  const voice = await deviceVoice();
  const l = listener();
  voice.start(l);

  mockRecognizer.emit('error', { error: 'no-speech', message: '' });
  mockRecognizer.end();

  expect(l.onFinal).toHaveBeenCalledTimes(1);
  expect(l.onFinal).toHaveBeenCalledWith('');
  expect(l.onUnavailable).not.toHaveBeenCalled();
});

test('asks for the phone’s language and region only, the form the recognizer’s locales are listed in', async () => {
  const voice = await deviceVoice();
  jest.mocked(Intl.DateTimeFormat.prototype.resolvedOptions).mockReturnValueOnce({
    ...new Intl.DateTimeFormat().resolvedOptions(),
    locale: 'zh-Hant-TW-u-hc-h12',
  });
  voice.start(listener());

  expect(mockRecognizer.start).toHaveBeenLastCalledWith(expect.objectContaining({ lang: 'zh-TW' }));
});

test('stopping, however often, settles the words heard once native ends the session', async () => {
  const voice = await deviceVoice();
  const l = listener();
  voice.start(l);
  mockRecognizer.emit('result', { isFinal: false, results: [{ transcript: 'Caught up on' }] });

  voice.stop();
  voice.stop();
  expect(mockRecognizer.session).toBe('stopping');
  mockRecognizer.emit('result', { isFinal: true, results: [{ transcript: 'Caught up on the role.' }] });
  expect(l.onFinal).not.toHaveBeenCalled();

  mockRecognizer.end();
  expect(l.onFinal).toHaveBeenCalledTimes(1);
  expect(l.onFinal).toHaveBeenCalledWith('Caught up on the role.');
});

test('a start while native still has a session ends at once with nothing heard; the one after listens', async () => {
  const voice = await deviceVoice();
  const first = listener();
  const second = listener();
  const third = listener();
  voice.start(first);

  voice.start(second);
  expect(second.onFinal).toHaveBeenCalledWith('');

  voice.stop();
  voice.start(third);
  expect(third.onFinal).toHaveBeenCalledWith('');
  expect(mockRecognizer.start).toHaveBeenCalledTimes(1);

  mockRecognizer.end();
  for (const l of [first, second, third]) expect(l.onFinal).toHaveBeenCalledTimes(1);

  const fourth = listener();
  voice.start(fourth);
  mockRecognizer.emit('result', { isFinal: false, results: [{ transcript: 'Caught up' }] });
  expect(mockRecognizer.start).toHaveBeenCalledTimes(2);
  expect(fourth.onInterim).toHaveBeenLastCalledWith('Caught up');
  expect(fourth.onFinal).not.toHaveBeenCalled();
});

test('a start native refuses holds off the next until its end, so that end isn’t taken for the next one’s', async () => {
  const voice = await deviceVoice();
  voice.start(listener());
  mockRecognizer.emit('error', { error: 'not-allowed', message: '' });

  const second = listener();
  voice.start(second);
  expect(second.onFinal).toHaveBeenCalledWith('');
  expect(mockRecognizer.start).toHaveBeenCalledTimes(1);

  mockRecognizer.end();
  const third = listener();
  voice.start(third);
  expect(mockRecognizer.start).toHaveBeenCalledTimes(2);
  expect(third.onFinal).not.toHaveBeenCalled();
  mockRecognizer.end();
  expect(third.onUnavailable).not.toHaveBeenCalled();
});
