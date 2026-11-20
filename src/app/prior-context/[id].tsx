import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { callName } from '@/domain/people';
import { useStore } from '@/store';

/** Edit what to remember before the next Conversation with a Person. */
export default function PriorContextSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { people, editPriorContext } = useStore();
  const person = people.find((p) => p.id === id);
  const [context, setContext] = useState(person?.priorContext ?? '');

  if (!person) return null;
  const name = callName(person.name);

  return (
    <View style={styles.sheet}>
      <Text accessibilityRole="header">Next time with {name}</Text>
      <TextField
        value={context}
        onChangeText={setContext}
        multiline
        autoFocus
        placeholder="Dictate or type"
        style={styles.input}
        accessibilityLabel={`Prior context for ${name}`}
      />
      <Button
        label="Save"
        onPress={() => {
          editPriorContext(person.id, context);
          router.back();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, padding: 16, gap: 12 },
  input: { minHeight: 96, padding: 8, borderWidth: 1, textAlignVertical: 'top' },
});
