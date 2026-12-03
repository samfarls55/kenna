import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Photo } from '@/components/photo';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { callName, dayDate, dueText, metaParts, shortDate, standing } from '@/domain/people';
import { useStore } from '@/store';
import { useLargeText } from '@/theme';
import { useCall } from '@/use-call';

export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { people, conversations, today, snooze } = useStore();
  const call = useCall();
  const big = useLargeText();

  const person = people.find((p) => p.id === id);
  if (!person) {
    return (
      <View style={styles.content}>
        <Text>This person is no longer in Kenna.</Text>
        <Button label="Back to Today" onPress={() => router.dismissTo('/')} />
      </View>
    );
  }

  const s = standing(person, conversations, today);
  const name = callName(person.name);
  const logConversation = () => router.push({ pathname: '/check/[id]', params: { id: person.id } });
  const history = conversations
    .filter((c) => c.personId === person.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Scroll testID="person-screen" contentContainerStyle={styles.content}>
      <Text testID="person-name" accessibilityRole="header">
        {person.name}
      </Text>
      <Text>{s.snoozed ? `Snoozed until ${dayDate(person.snoozedUntil!)}` : dueText(s.daysOver)}</Text>
      <Photo name={person.name} source={person.photo} size={76} />
      {/* At accessibility text sizes each fact gets its own line instead of breaking mid-fact around the dots. */}
      <Text>{metaParts(person, s.last).join(big ? '\n' : ' · ')}</Text>
      <Pressable
        onPress={() => router.push({ pathname: '/prior-context/[id]', params: { id: person.id } })}
        accessibilityRole="button"
        accessibilityLabel={person.priorContext ? `Prior context: ${person.priorContext}` : undefined}
        accessibilityHint="Opens a sheet to edit what to remember next time"
        style={styles.row}>
        <Text>{person.priorContext || 'Add what to remember next time'}</Text>
      </Pressable>

      {person.phone ? (
        <Button
          label={`Call ${name}`}
          accessibilityHint="Touch and hold for FaceTime"
          onPress={() => call(person)}
          onLongPress={() => router.push({ pathname: '/call/[id]', params: { id: person.id } })}
        />
      ) : (
        <Button
          label="Add number"
          accessibilityLabel={`Add a number for ${name}`}
          onPress={() => router.push({ pathname: '/number/[id]', params: { id: person.id } })}
        />
      )}
      <Button
        label="Log a Conversation"
        accessibilityHint="Records a Conversation from today, such as a call they started"
        onPress={logConversation}
      />
      {s.snoozed ? (
        <Button label="End snooze" onPress={() => snooze(person.id, undefined)} />
      ) : s.daysOver >= 0 ? (
        <Button label="Snooze" accessibilityLabel={`Snooze ${name}`} onPress={() => router.push(`/snooze/${person.id}`)} />
      ) : null}

      <Text accessibilityRole="header">Conversations</Text>
      {history.length === 0 && <Text>No Conversations yet</Text>}
      {history.map((c) => (
        <Pressable
          key={c.id}
          onPress={() => router.push(`/conversation/${c.id}`)}
          accessibilityRole="button"
          accessibilityHint="Opens a sheet to edit or delete"
          style={styles.row}>
          <Text>
            {shortDate(c.date)} · {c.note || 'Talked'}
          </Text>
        </Pressable>
      ))}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  row: { minHeight: 44, justifyContent: 'center' },
});
