import { router, useLocalSearchParams } from 'expo-router';
import { Keyboard, Microphone } from 'phosphor-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { useStore } from '@/store';
import { colors, motion, radius, spacing, useColors } from '@/theme';
import { useVoice } from '@/voice';

const QUESTIONS = ['What did you talk about?', 'Anything to remember for next time?'] as const;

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
  const { people, confirmConversation, editConversation, addPriorContext, inputMode, setInputMode } = useStore();
  const voice = useVoice();
  const c = useColors();
  const field = useRef<TextInputInstance>(null);
  const [step, setStep] = useState<0 | 1>(0);
  const [answers, setAnswers] = useState(['', '']);
  // The words heard so far while the mic is on; undefined when it's off.
  const [heard, setHeard] = useState<string>();
  // Whether the current listening session still owns the answer. Leaving the step or the
  // sheet ends it, so words the device settles afterwards are dropped.
  const live = useRef(false);
  // Prior context runs past three lines, and whether the User opened it up.
  const [long, setLong] = useState(false);
  const [expanded, setExpanded] = useState(false);
  // Swiping the sheet away unmounts it; this saves what the User typed unless Save already ran.
  const saved = useRef(false);
  const close = useRef<() => void>(undefined);
  useEffect(() => () => close.current?.(), []);

  const person = people.find((p) => p.id === id);
  if (!person) return null;

  const question = QUESTIONS[step];
  const last = step === 1;
  const listening = heard !== undefined;
  const shown = listening ? addTo(answers[step], heard) : answers[step];
  const current = step === 0 ? [shown, answers[1]] : [answers[0], shown];

  // Keeps what was heard so far and turns the mic off, before the step or the sheet goes.
  const settle = () => {
    if (!live.current) return current;
    live.current = false;
    voice.stop();
    setHeard(undefined);
    setAnswers(current);
    return current;
  };

  // Records the Conversation now and the cleaned-up answers once the model is done, so
  // the sheet can go right away. A failed cleanup keeps what the User said.
  const save = async (final: string[]) => {
    saved.current = true;
    const conversation = recorded ?? confirmConversation(person.id);
    const [note, next] = await Promise.all(
      final.map((answer) => (answer.trim() ? voice.cleanUp(answer).catch(() => answer) : answer)),
    );
    editConversation(conversation, note);
    addPriorContext(person.id, next);
  };
  close.current = () => {
    const final = settle();
    if (!saved.current && final.some((a) => a.trim())) save(final);
  };

  // Tap to start, tap to stop; the settled words go on the end of the answer. Without
  // on-device voice, the mic hands over to the keyboard and its dictation key. If the
  // User says no, or the phone can't listen on-device, the Recap stays on the keyboard.
  const talk = async () => {
    if (!voice.available) return field.current?.focus();
    if (listening) return voice.stop();
    if (!(await voice.requestPermission())) return setInputMode('keyboard');
    const s = step;
    live.current = true;
    setHeard('');
    voice.start({
      onInterim: (transcript) => {
        if (live.current) setHeard(transcript);
      },
      onFinal: (transcript) => {
        if (!live.current) return;
        live.current = false;
        setHeard(undefined);
        setAnswers((a) => a.map((answer, i) => (i === s ? addTo(answer, transcript) : answer)));
      },
    });
  };

  const advance = (final: string[]) => {
    if (!last) {
      setAnswers(final);
      setStep(1);
      return;
    }
    save(final);
    router.canGoBack() ? router.back() : router.replace('/');
  };

  return (
    <View style={styles.sheet}>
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
          onChangeText={(text) => setAnswers(step === 0 ? [text, answers[1]] : [answers[0], text])}
          multiline
          autoFocus={inputMode === 'keyboard'}
          style={styles.field}
          accessibilityLabel={question}
        />
        <View style={styles.input}>
          {inputMode === 'voice' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={listening ? 'Stop talking' : 'Start talking'}
              onPress={talk}
              style={({ pressed }) => [styles.mic, listening && styles.main, pressed && styles.pressed]}>
              <Microphone size={36} color={listening ? c.onAccent : c.text} weight={listening ? 'fill' : 'regular'} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={inputMode === 'voice' ? 'Type instead' : 'Talk instead'}
            onPress={() => {
              settle();
              setInputMode(inputMode === 'voice' ? 'keyboard' : 'voice');
            }}
            hitSlop={spacing.sm}
            style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
            {inputMode === 'voice' ? <Keyboard size={24} color={c.text} /> : <Microphone size={24} color={c.text} />}
          </Pressable>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              const final = settle();
              advance(step === 0 ? ['', final[1]] : [final[0], '']);
            }}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <Text variant="headline" style={styles.dim}>
              Skip
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => advance(settle())}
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
  ask: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.lg },
  field: { minHeight: 96, padding: spacing.md, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.surface, textAlignVertical: 'top' },
  input: { minHeight: 88, alignItems: 'center', justifyContent: 'center' },
  mic: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  toggle: { position: 'absolute', right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg, borderCurve: 'continuous' },
  main: { backgroundColor: colors.accent },
  onAccent: { color: colors.onAccent },
  pressed: { opacity: 0.6 },
});
