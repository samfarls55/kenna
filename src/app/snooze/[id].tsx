import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { callName, dayDate, snoozeChoices } from '@/domain/people';
import { useStore } from '@/store';

/** Snooze a Recommendation until a chosen day. Rhythm and due date stay as they are. */
export default function SnoozeSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { people, today, snooze } = useStore();

  const person = people.find((p) => p.id === id);
  if (!person) return null;

  return (
    <View style={styles.sheet}>
      <Text accessibilityRole="header">Snooze {callName(person.name)} until</Text>
      {snoozeChoices(today).map((choice) => (
        <Button
          key={choice.label}
          label={`${choice.label} · ${dayDate(choice.until)}`}
          accessibilityLabel={`${choice.label}, ${dayDate(choice.until)}`}
          onPress={() => {
            snooze(person.id, choice.until);
            router.back();
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 16, gap: 12 },
});
