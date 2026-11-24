import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { callName, dayDate } from '@/domain/people';
import { useStore } from '@/store';

/** Edit a past Conversation's note, or delete the Conversation. */
export default function ConversationSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { people, conversations, editConversation, deleteConversation } = useStore();
  const conversation = conversations.find((c) => c.id === id);
  const [opened] = useState(conversation?.note ?? '');
  const [note, setNote] = useState(opened);

  const person = conversation && people.find((p) => p.id === conversation.personId);
  if (!conversation || !person) return null;
  const name = callName(person.name);

  const remove = () => {
    deleteConversation(conversation.id);
    router.back();
  };
  const confirmDelete = () => {
    const title = `Delete this Conversation with ${name}?`;
    // react-native-web has no Alert; the browser confirm stands in for the preview.
    if (Platform.OS === 'web') {
      if (window.confirm(title)) remove();
      return;
    }
    Alert.alert(title, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: remove },
    ]);
  };

  return (
    <View style={styles.sheet}>
      <Text accessibilityRole="header">
        {name} · {dayDate(conversation.date)}
      </Text>
      <TextField
        value={note}
        onChangeText={setNote}
        multiline
        placeholder="Dictate or type"
        style={styles.input}
        accessibilityLabel={`Note about ${name}`}
      />
      <Button
        label="Save"
        onPress={() => {
          // An untouched draft writes nothing, so a Recap's cleanup that landed meanwhile stays.
          if (note !== opened) editConversation(conversation.id, note);
          router.back();
        }}
      />
      <Button label="Delete Conversation" onPress={confirmDelete} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, padding: 16, gap: 12 },
  input: { minHeight: 96, padding: 8, borderWidth: 1, textAlignVertical: 'top' },
});
