import { router } from 'expo-router';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { callName } from '@/domain/people';
import { useStore } from '@/store';
import { colors, motion, radius, spacing } from '@/theme';

const pressed = ({ pressed }: { pressed: boolean }) => pressed && styles.pressed;

/**
 * The Conversation check, centered over the app. There's no way past it but an
 * answer: Yes records the Conversation and opens capture; No answers the check.
 */
export function CheckDialog({ personId, onAnswer }: { personId?: string; onAnswer: () => void }) {
  const { people, confirmConversation, clearCheck } = useStore();
  const person = personId ? people.find((p) => p.id === personId) : undefined;

  return (
    <Modal visible={!!person} transparent animationType="none" statusBarTranslucent onRequestClose={() => {}}>
      {person && (
        <Animated.View entering={FadeIn.duration(motion.base)} style={styles.backdrop}>
          <Animated.View entering={FadeInDown.duration(motion.base)} style={styles.card} accessibilityViewIsModal>
            <Photo name={person.name} source={person.photo} size={88} />
            <Text variant="title" accessibilityRole="header" style={styles.question}>
              Did you talk to {callName(person.name)}?
            </Text>
            <View style={styles.answers}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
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
                  const conversationId = confirmConversation(person.id);
                  onAnswer();
                  router.push({ pathname: '/check/[id]', params: { id: person.id, conversationId } });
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
