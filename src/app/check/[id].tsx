import { router, useLocalSearchParams } from 'expo-router';
import { Keyboard as KeyboardIcon, Microphone } from 'phosphor-react-native';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { useStore } from '@/store';
import { colors, motion, radius, spacing, useColors } from '@/theme';
import { useVoice } from '@/voice';

const QUESTIONS = ['What did you talk about?', 'Anything to remember for next time?'] as const;

type Session = { ended?: Promise<void> };

/** New speech goes on the end of what's already there. */
const addTo = (answer: string, speech: string) => [answer.trimEnd(), speech.trim()].filter(Boolean).join(' ');

/**
 * The Recap after a Conversation: two questions, one per step, each skippable. The
 * check dialog opens it with `conversationId`, the Conversation it recorded at Yes.
 * Without one it logs a Conversation that happened elsewhere (an inbound call,
 * FaceTime from another app), recorded at Save. Closing the sheet partway keeps any
 * answer with text, recording the logged Conversation if need be.
 */
export default function CheckSheet() {
  const { id, conversationId: recorded } = useLocalSearchParams<{ id: string; conversationId?: string }>();
  const { people, confirmConversation, saveRecap, inputMode, setInputMode } = useStore();
  const voice = useVoice();
  const c = useColors();
  const field = useRef<TextInputInstance>(null);
  const [step, setStep] = useState<0 | 1>(0);
  const [answers, setAnswers] = useState(['', '']);
  // The answers ahead of the screen: an action can come before React shows the mic's last words.
  const latest = useRef(answers);
  // The words heard so far while the mic is on; undefined when it's off.
  const [heard, setHeard] = useState<string>();
  // The mic's session, from the tap that asks for permission until its last words land. It has
  // `ended` once the mic is on; an action that turns the mic off waits for that.
  const session = useRef<Session>(undefined);
  // The step the User skipped: its answer, with any words the mic settles into it, is
  // dropped, even when the sheet closes while they settle.
  const skipped = useRef<0 | 1>(undefined);
  // Set while an action waits for the mic to settle, so a second tap does nothing.
  const waiting = useRef(false);
  // Set when an action changes the step or input mode, so the mic it takes away can't start.
  // Cleared once the change is on screen, not by a render before that.
  const leaving = useRef(false);
  useLayoutEffect(() => {
    leaving.current = false;
  }, [step, inputMode]);
  // Set once the sheet has gone.
  const gone = useRef(false);
  // The keyboard's height while it's up. The sheet opens only at its large detent, flush
  // with the bottom of the window, so lifting its bottom by this much clears the keyboard.
  const [keyboard, setKeyboard] = useState(0);
  // Prior context runs past three lines, and whether the User opened it up.
  const [long, setLong] = useState(false);
  const [expanded, setExpanded] = useState(false);
  // Swiping the sheet away unmounts it; this saves what the User typed unless Save already ran.
  const saved = useRef(false);
  const close = useRef<() => Promise<void>>(undefined);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      void close.current?.();
    };
  }, []);
  useEffect(() => {
    // Moves with the keyboard, on its own timing, rather than jumping once it's there.
    const subscriptions = [
      Keyboard.addListener('keyboardWillShow', (e) => {
        Keyboard.scheduleLayoutAnimation(e);
        setKeyboard(e.endCoordinates.height);
      }),
      Keyboard.addListener('keyboardWillHide', (e) => {
        Keyboard.scheduleLayoutAnimation(e);
        setKeyboard(0);
      }),
    ];
    return () => {
      for (const s of subscriptions) s.remove();
    };
  }, []);
  // Switching to the keyboard, by choice or because voice can't run, opens it on the
  // answer; switching back to talking puts it away.
  useEffect(() => {
    if (inputMode === 'keyboard') field.current?.focus();
    else field.current?.blur();
  }, [inputMode]);

  const person = people.find((p) => p.id === id);
  if (!person) return null;

  const question = QUESTIONS[step];
  const last = step === 1;
  const listening = heard !== undefined;
  const shown = listening ? addTo(answers[step], heard) : answers[step];

  const write = (next: string[]) => {
    latest.current = next;
    setAnswers(next);
  };

  // Turns the mic off and waits for its last words, before the step or the sheet goes. A mic
  // still asking for permission never starts.
  const settle = async () => {
    const ended = session.current?.ended;
    if (ended) {
      voice.stop();
      await ended;
    } else {
      session.current = undefined;
    }
    return latest.current.map((answer, i) => (i === skipped.current ? '' : answer));
  };

  // Runs an action with the settled answers. A second tap while it waits does nothing.
  const settled = (action: (final: string[]) => void, skip = false) => () => {
    if (waiting.current) return;
    waiting.current = true;
    if (skip) skipped.current = step;
    void settle().then((final) => {
      waiting.current = false;
      leaving.current = true;
      action(final);
    });
  };

  // Records the Conversation now and the cleaned-up answers once the model is done, so
  // the sheet can go right away. A failed cleanup keeps what the User said; an undone
  // Save gets nothing.
  const save = async (final: string[]) => {
    saved.current = true;
    const conversation = recorded ?? confirmConversation(person.id);
    const [note, next] = await Promise.all(
      final.map((answer) => (answer.trim() ? voice.cleanUp(answer).catch(() => answer) : answer)),
    );
    saveRecap(conversation, note, next);
  };
  close.current = async () => {
    const final = await settle();
    if (!saved.current && final.some((a) => a.trim())) await save(final);
  };

  const toKeyboard = () => {
    leaving.current = true;
    setInputMode('keyboard');
  };

  // Tap to start, tap to stop; the settled words go on the end of the answer. Without
  // on-device voice, the mic hands over to the keyboard and its dictation key. If the
  // User says no, the prompt fails, or the phone can't listen on-device, the Recap stays on the keyboard.
  const talk = () => {
    if (!voice.available) return field.current?.focus();
    if (listening) return voice.stop();
    // Asking, on but not yet on screen, or about to go.
    if (session.current || leaving.current) return;
    const s: Session = {};
    session.current = s;
    void voice
      .requestPermission()
      .catch(() => false)
      .then((granted) => {
        if (session.current !== s) return;
        if (granted) return listen(s);
        session.current = undefined;
        toKeyboard();
      });
  };

  const listen = (s: Session) => {
    setHeard('');
    s.ended = new Promise((resolve) =>
      voice.start({
        onInterim: setHeard,
        onFinal: (transcript) => {
          session.current = undefined;
          setHeard(undefined);
          write(latest.current.map((answer, i) => (i === step ? addTo(answer, transcript) : answer)));
          resolve();
        },
        onUnavailable: toKeyboard,
      }),
    );
  };

  const advance = (final: string[]) => {
    if (!last) {
      write(final);
      setStep(1);
      return;
    }
    if (saved.current) return;
    void save(final);
    // Swiped away while the mic settled: the sheet has already gone, so going back would leave the screen beneath.
    if (gone.current) return;
    router.canGoBack() ? router.back() : router.replace('/');
  };

  return (
    <View style={[styles.sheet, { paddingBottom: keyboard }]}>
      <Scroll style={styles.above} contentContainerStyle={styles.aboveContent}>
        {last && person.priorContext !== '' && (
          <Animated.View entering={FadeIn.duration(motion.base).easing(motion.settle)} style={styles.prior}>
            <Text variant="callout" numberOfLines={expanded ? undefined : 3} style={styles.dim}>
              {person.priorContext}
            </Text>
            {/* Lays the full text out unseen, to tell whether three lines cut it short. */}
            <Text
              variant="callout"
              testID="prior-context-measure"
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              onTextLayout={(e) => setLong(e.nativeEvent.lines.length > 3)}
              style={styles.measure}>
              {person.priorContext}
            </Text>
            {long && !expanded && (
              <Pressable accessibilityRole="button" onPress={() => setExpanded(true)} hitSlop={spacing.sm} style={styles.more}>
                <Text variant="footnote" style={styles.dim}>
                  more
                </Text>
              </Pressable>
            )}
          </Animated.View>
        )}
      </Scroll>
      <Animated.View key={step} entering={FadeIn.duration(motion.base).easing(motion.settle)} style={styles.ask}>
        <Text variant="title" accessibilityRole="header">
          {question}
        </Text>
        <TextField
          ref={field}
          value={shown}
          editable={!listening}
          onChangeText={(text) => write(latest.current.map((answer, i) => (i === step ? text : answer)))}
          multiline
          autoFocus={inputMode === 'keyboard'}
          style={[styles.field, keyboard > 0 && styles.fieldAboveKeyboard]}
          accessibilityLabel={question}
        />
        <View style={styles.input}>
          {inputMode === 'voice' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={listening ? 'Stop talking' : 'Start talking'}
              onPress={talk}
              style={({ pressed }) => [styles.mic, keyboard > 0 && styles.micAboveKeyboard, listening && styles.listening, pressed && styles.pressed]}>
              <Microphone size={keyboard > 0 ? 24 : 36} color={listening ? c.background : c.text} weight={listening ? 'fill' : 'regular'} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={inputMode === 'voice' ? 'Type instead' : 'Talk instead'}
            onPress={settled(() => setInputMode(inputMode === 'voice' ? 'keyboard' : 'voice'))}
            hitSlop={spacing.sm}
            style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
            {inputMode === 'voice' ? <KeyboardIcon size={24} color={c.text} /> : <Microphone size={24} color={c.text} />}
          </Pressable>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={settled(advance, true)}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <Text variant="headline" style={styles.dim}>
              Skip
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={settled(advance)}
            style={({ pressed }) => [styles.action, styles.main, pressed && styles.pressed]}>
            <Text variant="headline" style={styles.onAccent}>
              {last ? 'Save' : 'Next'}
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.background },
  above: { flex: 1 },
  aboveContent: { padding: spacing.md, paddingTop: spacing.lg },
  prior: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: colors.surface },
  measure: { position: 'absolute', left: spacing.md, right: spacing.md, opacity: 0 },
  more: { alignSelf: 'flex-start' },
  dim: { color: colors.secondaryText },
  // A long answer scrolls inside its field, which gives way first when space runs short, so Stop, Next and Save stay on screen.
  ask: { flexShrink: 1, gap: spacing.md, padding: spacing.md, paddingBottom: spacing.lg },
  field: { flexShrink: 1, minHeight: 96, maxHeight: 160, padding: spacing.md, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.surface, textAlignVertical: 'top' },
  // Above the keyboard a small iPhone (SE) has little room, so the field can shrink to about two lines.
  fieldAboveKeyboard: { minHeight: 56 },
  // As tall as the mic when it's there, else as tall as the toggle, which sits over the row.
  input: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  mic: { width: 88, height: 88, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  // Editing a transcript brings the keyboard up in voice mode too; a small iPhone needs the room.
  micAboveKeyboard: { width: 44, height: 44 },
  toggle: { position: 'absolute', right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg, borderCurve: 'continuous' },
  main: { backgroundColor: colors.accent },
  listening: { backgroundColor: colors.text },
  onAccent: { color: colors.onAccent },
  pressed: { opacity: 0.6 },
});
