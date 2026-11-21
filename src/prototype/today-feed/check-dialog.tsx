// PROTOTYPE: the Conversation check as a centered dialog that must be answered.
// No backdrop dismiss, no close button: Yes or No.
import { router } from 'expo-router';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { callName } from '@/domain/people';
import { useStore } from '@/store';
import { colors, motion, radius, spacing } from '@/theme';

import { Avatar } from './variant-a7-calm';

export function CheckDialog({ personId, onDone }: { personId?: string; onDone: () => void }) {
  const { people, photoOnToday, confirmConversation, clearCheck } = useStore();
  const person = personId ? people.find((p) => p.id === personId) : undefined;

  return (
    <Modal visible={!!person} transparent animationType="none" onRequestClose={() => {}} statusBarTranslucent>
      {person && (
        <Animated.View entering={FadeIn.duration(motion.base)} style={styles.backdrop}>
          <Animated.View entering={FadeInDown.duration(motion.base)} style={styles.card} accessibilityViewIsModal>
            <Avatar person={person} size={88} photos={photoOnToday} />
            <Text variant="title" style={styles.title} accessibilityRole="header">
              Did you talk to {callName(person.name)}?
            </Text>
            <View style={styles.buttons}>
              <Pressable
                onPress={() => {
                  clearCheck();
                  onDone();
                }}
                style={({ pressed }) => [styles.btn, styles.no, pressed && styles.pressed]}>
                <Text variant="headline">No</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  const cid = confirmConversation(person.id);
                  onDone();
                  router.push({ pathname: '/check/[id]', params: { id: person.id, cid } });
                }}
                style={({ pressed }) => [styles.btn, styles.yes, pressed && styles.pressed]}>
                <Text variant="headline" style={styles.yesText}>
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
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(35,38,43,0.55)' },
  card: { ...card, width: '100%', maxWidth: 360, alignItems: 'center', gap: spacing.lg, padding: spacing.lg, paddingTop: spacing.xl, backgroundColor: colors.background },
  title: { textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  btn: { ...card, flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  no: { backgroundColor: colors.surface },
  yes: { backgroundColor: colors.accent },
  yesText: { color: colors.onAccent },
  pressed: { opacity: 0.6 },
});
