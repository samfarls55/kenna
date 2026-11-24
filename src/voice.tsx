import { requireOptionalNativeModule } from 'expo';
import { ExpoLocalLlmModule, generate } from 'expo-local-llm';
import { createContext, use } from 'react';
import type { ExpoSpeechRecognitionErrorCode, ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

/** What the User hears back while talking: words so far, then the settled words when they stop. */
export type Listener = {
  onInterim: (transcript: string) => void;
  /** Always comes once listening ends, even after `stop` or an error. */
  onFinal: (transcript: string) => void;
  /** After `onFinal`, when the phone turned out unable to listen on-device, or isn't allowed to. */
  onUnavailable: () => void;
};

/**
 * Voice and cleanup: the one place that knows whether on-device speech recognition and
 * note cleanup exist. Everything else reads `available` and never asks about the build.
 */
export type Voice = {
  /** Whether on-device speech recognition can run. Decided once, at startup. */
  available: boolean;
  /** Asks for the microphone; true when granted and the phone can recognise speech on-device. */
  requestPermission: () => Promise<boolean>;
  start: (listener: Listener) => void;
  stop: () => void;
  /**
   * Returns the text tidied up by Apple's on-device model, or unchanged when the phone has
   * no model. It can reject; the Recap then keeps the text as the User left it.
   */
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

// Errors meaning the phone can't listen on-device or isn't allowed to; anything else just ends listening.
const UNAVAILABLE: ExpoSpeechRecognitionErrorCode[] = ['not-allowed', 'service-not-allowed', 'language-not-supported'];

/**
 * Speech through Apple's recognizer, on the phone only: audio never goes to a server.
 * It listens until stopped, sending the words so far, and settles them once it ends.
 */
function speech(recognizer: typeof ExpoSpeechRecognitionModule): Voice {
  // The session, from `start` until native ends it. The patched module sends one `end` for
  // each start, with the mic off for good, however it goes and whenever it's stopped. All the
  // session's results and errors come before it. One session at a time, so none of them can
  // be taken for another's.
  let current: { hear: (transcript: string, isFinal: boolean) => void; fail: (error: ExpoSpeechRecognitionErrorCode) => void; finish: () => void } | undefined;

  recognizer.addListener('result', ({ isFinal, results }) => current?.hear(results[0]?.transcript.trim() ?? '', isFinal));
  recognizer.addListener('error', ({ error }) => current?.fail(error));
  recognizer.addListener('end', () => {
    const s = current;
    current = undefined;
    s?.finish();
  });

  return {
    available: true,
    // On-device recognition needs only the microphone, not Apple's speech permission.
    requestPermission: async () =>
      recognizer.supportsOnDeviceRecognition() && (await recognizer.requestMicrophonePermissionsAsync()).granted,
    start: (listener) => {
      // Still winding down the last session: this one ends with nothing heard, and the User taps again.
      if (current) return listener.onFinal('');
      // Continuous recognition settles each utterance as it goes; the words so far are
      // those plus whatever the current utterance has heard.
      let settled = '';
      let pending = '';
      let unavailable = false;
      const sofar = () => [settled, pending].filter(Boolean).join(' ');
      current = {
        hear: (transcript, isFinal) => {
          if (isFinal) {
            settled = [settled, transcript].filter(Boolean).join(' ');
            pending = '';
          } else {
            pending = transcript;
          }
          listener.onInterim(sofar());
        },
        fail: (error) => {
          if (UNAVAILABLE.includes(error)) unavailable = true;
        },
        finish: () => {
          listener.onFinal(sofar());
          if (unavailable) listener.onUnavailable();
        },
      };
      // `supportsOnDeviceRecognition()` checks the recognizer for the phone's own locale, so
      // listen in that one too. The module matches it exactly against Apple's list, which
      // has language and region only (`en-US`), so drop scripts and extensions.
      const [language, ...subtags] = Intl.DateTimeFormat().resolvedOptions().locale.split('-');
      const region = subtags.find((tag) => /^([A-Z]{2}|\d{3})$/.test(tag));
      recognizer.start({
        lang: region ? `${language}-${region}` : language,
        requiresOnDeviceRecognition: true,
        interimResults: true,
        continuous: true,
      });
    },
    stop: () => recognizer.stop(),
    cleanUp: keyboardOnly.cleanUp,
  };
}

const CLEANUP = `You tidy up a note someone dictated. Fix punctuation and capitals, and remove filler words and false starts.
Keep their words and meaning. Add nothing. Reply with the note only, as plain text.`;

/** Apple's Foundation Models, on the phone only. An empty reply keeps the original. */
const cleanUp = async (text: string) => (await generate(text, { instructions: CLEANUP, options: { temperature: 0 } })).trim() || text;

// Expo Go doesn't have the native modules, so the packages are only reached through them
// when the development build does. Speech and cleanup are checked apart: cleanup runs
// whenever Apple Intelligence is on (iOS 26+), even if on-device speech isn't there.
const recognizer = requireOptionalNativeModule<typeof ExpoSpeechRecognitionModule>('ExpoSpeechRecognition');
const deviceVoice: Voice = {
  ...(recognizer ? speech(recognizer) : keyboardOnly),
  ...(ExpoLocalLlmModule?.getAvailability() === 'available' && { cleanUp }),
};

const VoiceContext = createContext<Voice>(deviceVoice);

/** Tests wrap screens in this to swap in a fake Voice. The app uses the device's. */
export const VoiceProvider = VoiceContext;

export function useVoice(): Voice {
  return use(VoiceContext);
}
