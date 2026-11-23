import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { dayDate, dueText, upcoming } from '@/domain/people';
import { useStore } from '@/store';

export default function PeopleScreen() {
  const { people, conversations, today } = useStore();

  return (
    <Scroll contentContainerStyle={styles.content}>
      <Text accessibilityRole="header">People · {people.length}</Text>
      <Button label="Add people" onPress={() => router.push('/add-people')} />
      {people.length === 0 && <Text>No people yet</Text>}
      {upcoming(people, conversations, today).map((s) => {
        const status = s.snoozed ? `snoozed until ${dayDate(s.person.snoozedUntil!)}` : dueText(s.daysOver);
        return (
          <Pressable
            key={s.person.id}
            onPress={() => router.push(`/person/${s.person.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`${s.person.name}, ${s.person.label}, ${status}`}
            accessibilityHint="Opens notes and history"
            style={styles.row}>
            <Text>{s.person.name}</Text>
            <Text>
              {s.person.label} · {status}
            </Text>
          </Pressable>
        );
      })}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 8 },
  row: { minHeight: 44, paddingVertical: 4, justifyContent: 'center' },
});
