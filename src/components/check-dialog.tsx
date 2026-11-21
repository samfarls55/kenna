import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, Keyframe } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { callName } from '@/domain/people';
import { useStore } from '@/store';
import { colors, motion, radius, spacing } from '@/theme';

const pressed = ({ pressed }: { pressed: boolean }) => pressed && styles.pressed;

// A quick scale-up that settles without overshoot, like a system alert.
const popIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.9 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: motion.settle },
}).duration(motion.base);

/**
 * The Conversation check, centered over the app. There's no way past it but an
 * answer: Yes records the Conversation and opens capture; No answers the check.
 */
export function CheckDialog({ personId, onAnswer }: { personId?: string; onAnswer: () => void }) {
  const { people, confirmConversation, clearCheck } = useStore();
  const person = personId ? people.find((p) => p.id === personId) : undefined;
  // iOS can't present the capture sheet while this Modal is still up, so Yes waits for onDismiss there.
  const afterDismiss = useRef<() => void>(undefined);

  // A soft tap as it pops up, so the question is felt as well as seen.
  useEffect(() => {
    if (personId) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  }, [personId]);

  return (
    <Modal
      visible={!!person}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {}}
      onDismiss={() => {
        afterDismiss.current?.();
        afterDismiss.current = undefined;
      }}>
      {person && (
        <Animated.View entering={FadeIn.duration(motion.fast)} style={styles.backdrop}>
          <Animated.View entering={popIn} style={styles.card} accessibilityViewIsModal>
            <Photo name={person.name} source={person.photo} size={88} />
            <Text variant="title" accessibilityRole="header" style={styles.question}>
              Did you talk to {callName(person.name)}?
            </Text>
            <View style={styles.answers}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync();
                  clearCheck();
                  onAnswer();
                }}
                style={(s) => [styles.answer, styles.no, pressed(s)]}>
                <Text variant="headline">No</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityHint="Saves the Conversation and opens a note"
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  // Record and open capture together, so the undo bar waits for the sheet like any Save.
                  const capture = () => {
                    const conversationId = confirmConversation(person.id);
                    router.push({ pathname: '/check/[id]', params: { id: person.id, conversationId } });
                  };
                  onAnswer();
                  if (Platform.OS === 'ios') afterDismiss.current = capture;
                  else capture();
                }}
                style={(s) => [styles.answer, styles.yes, pressed(s)]}>
                <Text variant="headline" style={styles.onAccent}>
                  Yes
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </Animated.View>
      )}
    </Modal>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, backgroundColor: colors.scrim },
  card: { ...card, width: '100%', maxWidth: 360, alignItems: 'center', gap: spacing.lg, padding: spacing.lg, paddingTop: spacing.xl, backgroundColor: colors.background },
  question: { textAlign: 'center' },
  answers: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  answer: { ...card, flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  no: { backgroundColor: colors.surface },
  yes: { backgroundColor: colors.accent },
  onAccent: { color: colors.onAccent },
  pressed: { opacity: 0.6 },
});
