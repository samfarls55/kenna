import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { callName } from '@/domain/people';
import { useStore } from '@/store';

/**
 * "Did you talk?" after a call started from Kenna, then the capture step. With `log`,
 * it opens straight on capture to record a Conversation that happened elsewhere
 * (an inbound call, FaceTime from another app); nothing is recorded until Save.
 */
export default function CheckSheet() {
  const { id, log, cid } = useLocalSearchParams<{ id: string; log?: string; cid?: string }>();
  const { people, confirmConversation, editConversation, editPriorContext, clearCheck } = useStore();
  // Set at "Yes": the Conversation is already recorded, so closing the sheet keeps it.
  // PROTOTYPE: `cid` arrives when the check dialog already recorded the Conversation.
  const [conversationId, setConversationId] = useState<string | undefined>(cid);
  const [note, setNote] = useState('');
  // Prior context being edited in place; undefined while it's only shown.
  const [context, setContext] = useState<string>();

  const person = people.find((p) => p.id === id);
  if (!person) return null;
  const name = callName(person.name);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!conversationId && !log) {
    return (
      <View style={styles.sheet}>
        <Text accessibilityRole="header">Did you talk to {name}?</Text>
        <Button label="Yes" onPress={() => setConversationId(confirmConversation(person.id))} />
        <Button
          label="Not this time"
          onPress={() => {
            clearCheck();
            close();
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.sheet}>
      <Text accessibilityRole="header">What did you talk about?</Text>
      {context !== undefined ? (
        <TextField
          value={context}
          onChangeText={setContext}
          multiline
          autoFocus
          placeholder="What to remember next time"
          style={styles.input}
          accessibilityLabel={`Prior context for ${name}`}
        />
      ) : person.priorContext ? (
        <>
          <Text numberOfLines={3}>{person.priorContext}</Text>
          <Button
            label="Edit"
            accessibilityLabel={`Edit Prior context for ${name}`}
            onPress={() => setContext(person.priorContext)}
          />
        </>
      ) : (
        <Button label="Add what to remember next time" onPress={() => setContext('')} />
      )}
      <TextField
        value={note}
        onChangeText={setNote}
        multiline
        autoFocus={context === undefined}
        placeholder="Dictate or type"
        style={styles.input}
        accessibilityLabel={`Note about ${name}`}
      />
      <Button
        label={note.trim() || context !== undefined ? 'Save' : 'Save without a note'}
        onPress={() => {
          editConversation(conversationId ?? confirmConversation(person.id), note);
          if (context !== undefined) editPriorContext(person.id, context);
          close();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, padding: 16, gap: 12 },
  input: { minHeight: 96, padding: 8, borderWidth: 1, textAlignVertical: 'top' },
});
