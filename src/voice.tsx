import { requireOptionalNativeModule, type EventSubscription } from 'expo';
import { createContext, use } from 'react';
import type { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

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
  /** Asks for microphone and speech permission; true when granted and the phone can recognise speech on-device. */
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

/**
 * Speech through Apple's recognizer, on the phone only: audio never goes to a server.
 * It listens until stopped, sending the words so far, and settles them once it ends.
 */
function speech(recognizer: typeof ExpoSpeechRecognitionModule): Voice {
  let subscriptions: EventSubscription[] = [];
  const unsubscribe = () => {
    for (const s of subscriptions) s.remove();
    subscriptions = [];
  };

  return {
    available: true,
    requestPermission: async () =>
      recognizer.supportsOnDeviceRecognition() && (await recognizer.requestPermissionsAsync()).granted,
    start: (listener) => {
      unsubscribe();
      // Continuous recognition settles each utterance as it goes; the words so far are
      // those plus whatever the current utterance has heard.
      let settled = '';
      let pending = '';
      const sofar = () => [settled, pending].filter(Boolean).join(' ');
      subscriptions = [
        recognizer.addListener('result', ({ isFinal, results }) => {
          const transcript = results[0]?.transcript.trim() ?? '';
          if (isFinal) {
            settled = [settled, transcript].filter(Boolean).join(' ');
            pending = '';
          } else {
            pending = transcript;
          }
          listener.onInterim(sofar());
        }),
        // Fires after stop, after an error, or when there was nothing to hear.
        recognizer.addListener('end', () => {
          unsubscribe();
          listener.onFinal(sofar());
        }),
      ];
      recognizer.start({ requiresOnDeviceRecognition: true, interimResults: true, continuous: true });
    },
    stop: () => recognizer.stop(),
    cleanUp: async (text) => text,
  };
}

// Expo Go doesn't have the native module, so the package is only reached through it when
// the development build does. #15 adds the cleanup model's module the same way.
const recognizer = requireOptionalNativeModule<typeof ExpoSpeechRecognitionModule>('ExpoSpeechRecognition');
const deviceVoice: Voice = recognizer ? speech(recognizer) : keyboardOnly;

const VoiceContext = createContext<Voice>(deviceVoice);

/** Tests wrap screens in this to swap in a fake Voice. The app uses the device's. */
export const VoiceProvider = VoiceContext;

export function useVoice(): Voice {
  return use(VoiceContext);
}
