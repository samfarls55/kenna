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
  // The session native is running, from `start` until its end, and whether it was told to stop.
  let current: { stopped: boolean; hear: (transcript: string, isFinal: boolean) => void; finish: (unavailable: boolean) => void } | undefined;
  // Whether native may still send `start` for the last session. Stopped while native is still
  // making the recognizer, it ends at once (or, on first use, not at all) and starts listening
  // anyway; so a start for a stopped or ended session stops it again.
  let starting = false;
  // A session asked for while native might still start or end the last one; it begins on
  // that end, so the end can't be taken for its own.
  let next: { listener: Listener; begin: () => void } | undefined;

  const end = (unavailable: boolean) => {
    const s = current;
    current = undefined;
    s?.finish(unavailable);
  };
  recognizer.addListener('start', () => {
    starting = false;
    if (!current || current.stopped) recognizer.stop();
  });
  recognizer.addListener('result', ({ isFinal, results }) => current?.hear(results[0]?.transcript.trim() ?? '', isFinal));
  // Native can send these with no end after, such as when it can't begin at all.
  recognizer.addListener('error', ({ error }) => {
    starting = false;
    if (UNAVAILABLE.includes(error)) end(true);
  });
  // Fires after stop, after any other error, or when there was nothing to hear.
  recognizer.addListener('end', () => {
    end(false);
    if (starting) return;
    const n = next;
    next = undefined;
    n?.begin();
  });

  return {
    available: true,
    // On-device recognition needs only the microphone, not Apple's speech permission.
    requestPermission: async () =>
      recognizer.supportsOnDeviceRecognition() && (await recognizer.requestMicrophonePermissionsAsync()).granted,
    start: (listener) => {
      // Continuous recognition settles each utterance as it goes; the words so far are
      // those plus whatever the current utterance has heard.
      let settled = '';
      let pending = '';
      const sofar = () => [settled, pending].filter(Boolean).join(' ');
      const begin = () => {
        current = {
          stopped: false,
          hear: (transcript, isFinal) => {
            if (isFinal) {
              settled = [settled, transcript].filter(Boolean).join(' ');
              pending = '';
            } else {
              pending = transcript;
            }
            listener.onInterim(sofar());
          },
          finish: (unavailable) => {
            listener.onFinal(sofar());
            if (unavailable) listener.onUnavailable();
          },
        };
        starting = true;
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
      };
      if (current || starting) next = { listener, begin };
      else begin();
    },
    stop: () => {
      if (next) {
        next.listener.onFinal('');
        next = undefined;
      } else if (current) {
        current.stopped = true;
        recognizer.stop();
      }
    },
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
