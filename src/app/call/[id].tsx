import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { callName } from '@/domain/people';
import { useStore } from '@/store';
import { useCall, type CallKind } from '@/use-call';

const CHOICES: { label: string; kind: CallKind }[] = [
  { label: 'Phone', kind: 'phone' },
  { label: 'FaceTime Audio', kind: 'facetime-audio' },
  { label: 'FaceTime Video', kind: 'facetime' },
];

/** How to call, from a long-press on Call. Every choice gets the same Conversation check. */
export default function CallSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { people } = useStore();
  const call = useCall();

  const person = people.find((p) => p.id === id);
  if (!person) return null;

  return (
    <View style={styles.sheet}>
      <Text accessibilityRole="header">Call {callName(person.name)}</Text>
      {CHOICES.map((choice) => (
        <Button
          key={choice.kind}
          label={choice.label}
          onPress={() => {
            router.back();
            call(person, choice.kind);
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 16, gap: 12 },
});
