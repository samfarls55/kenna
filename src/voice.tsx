import { createContext, use } from 'react';

/** What the User hears back while talking: words so far, then the settled words when they stop. */
export type Listener = {
  onInterim: (transcript: string) => void;
  onFinal: (transcript: string) => void;
};

/**
 * Voice and cleanup: the one place that knows whether on-device speech recognition and
 * note cleanup exist. Everything else reads `available` and never asks about the build.
 */
export type Voice = {
  /** Whether on-device recognition and cleanup can run. Decided once, at startup. */
  available: boolean;
  /** Asks for microphone and speech permission; true when granted. */
  requestPermission: () => Promise<boolean>;
  start: (listener: Listener) => void;
  stop: () => void;
  /** Returns the text tidied up, or unchanged when cleanup is unavailable or fails. */
  cleanUp: (text: string) => Promise<string>;
};

/** Expo Go has no native speech or model modules, so the Recap falls back to the keyboard and its dictation key. */
const keyboardOnly: Voice = {
  available: false,
  requestPermission: async () => false,
  start: () => {},
  stop: () => {},
  cleanUp: async (text) => text,
};

// The native adapters (#14 speech, #15 cleanup) are picked here, by checking with
// `requireOptionalNativeModule` from `expo` whether their modules are in the build.
const deviceVoice: Voice = keyboardOnly;

const VoiceContext = createContext<Voice>(deviceVoice);

/** Tests wrap screens in this to swap in a fake Voice. The app uses the device's. */
export const VoiceProvider = VoiceContext;

export function useVoice(): Voice {
  return use(VoiceContext);
}
