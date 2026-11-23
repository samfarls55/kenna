import { renderHook } from 'expo-router/testing-library';

import type { Listener } from '@/voice';

// Stands in for expo-speech-recognition's native module, the way the development build has it.
const mockRecognizer = {
  handlers: {} as Record<string, (event: unknown) => void>,
  supportsOnDeviceRecognition: jest.fn(() => true),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestMicrophonePermissionsAsync: jest.fn(async () => ({ granted: true })),
  start: jest.fn(),
  stop: jest.fn(),
  addListener: jest.fn((event: string, handler: (event: unknown) => void) => {
    mockRecognizer.handlers[event] = handler;
    return { remove: () => delete mockRecognizer.handlers[event] };
  }),
  emit: (event: string, payload?: unknown) => mockRecognizer.handlers[event]?.(payload),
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

test('an error meaning the phone can’t listen on-device ends listening and says so', async () => {
  const voice = await deviceVoice();
  const l = listener();
  voice.start(l);

  mockRecognizer.emit('result', { isFinal: false, results: [{ transcript: 'Caught up' }] });
  mockRecognizer.emit('error', { error: 'service-not-allowed', message: '' });
  mockRecognizer.emit('end');

  expect(l.onFinal).toHaveBeenCalledTimes(1);
  expect(l.onFinal).toHaveBeenCalledWith('Caught up');
  expect(l.onUnavailable).toHaveBeenCalledTimes(1);
});

test('an ordinary error, like hearing nothing, just ends listening', async () => {
  const voice = await deviceVoice();
  const l = listener();
  voice.start(l);

  mockRecognizer.emit('error', { error: 'no-speech', message: '' });
  mockRecognizer.emit('end');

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

test('an error meaning the phone can’t listen ends listening even when no end follows', async () => {
  const voice = await deviceVoice();
  const l = listener();
  voice.start(l);

  // Native start sends this when it can't begin, and never ends.
  mockRecognizer.emit('error', { error: 'not-allowed', message: '' });
  expect(l.onFinal).toHaveBeenCalledTimes(1);
  expect(l.onFinal).toHaveBeenCalledWith('');
  expect(l.onUnavailable).toHaveBeenCalledTimes(1);

  mockRecognizer.emit('end');
  expect(l.onFinal).toHaveBeenCalledTimes(1);
  expect(l.onUnavailable).toHaveBeenCalledTimes(1);
});

test('stopping before the recognizer has started stops it again once it does', async () => {
  const voice = await deviceVoice();
  const l = listener();
  voice.start(l);
  mockRecognizer.stop.mockClear();

  // On first use native is still creating the recognizer, so stop ends at once.
  voice.stop();
  mockRecognizer.emit('end');
  mockRecognizer.emit('start');

  expect(l.onFinal).toHaveBeenCalledTimes(1);
  expect(mockRecognizer.stop).toHaveBeenCalledTimes(2);
});

test('a recognizer starting for the current session keeps listening', async () => {
  const voice = await deviceVoice();
  voice.start(listener());
  mockRecognizer.stop.mockClear();

  mockRecognizer.emit('start');

  expect(mockRecognizer.stop).not.toHaveBeenCalled();
});
