import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { callName, dueText, metaLine, queue, upcoming, type Standing } from '@/domain/people';
import { useStore } from '@/store';
import { useCall } from '@/use-call';

export default function TodayScreen() {
  const { people, conversations, today, photoOnToday, openCheck } = useStore();
  const call = useCall();

  const [next, ...rest] = queue(people, conversations, today);
  const waiting = next ? [] : upcoming(people, conversations, today).filter((s) => !s.snoozed);
  const comingUp = waiting.slice(0, 3);
  const checking = openCheck ? people.find((p) => p.id === openCheck) : undefined;
  const snoozedCount = people.filter((p) => p.snoozedUntil !== undefined && p.snoozedUntil > today).length;

  const row = (s: Standing) => (
    <Pressable
      key={s.person.id}
      onPress={() => router.push(`/person/${s.person.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${s.person.name}, ${s.person.label}, ${dueText(s.daysOver)}`}
      accessibilityHint="Opens notes and history"
      style={styles.row}>
      <Text>{s.person.name}</Text>
      <Text>
        {s.person.label} · {dueText(s.daysOver)}
      </Text>
    </Pressable>
  );

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      {checking && (
        <Button
          label={`Did you talk to ${callName(checking.name)}?`}
          accessibilityHint="Opens a sheet to answer"
          onPress={() => router.push(`/check/${checking.id}`)}
        />
      )}

      {next ? (
        <View style={styles.section}>
          <Text accessibilityRole="header">{next.person.name}</Text>
          <Text>{dueText(next.daysOver)}</Text>
          {photoOnToday && <Photo source={next.person.photo} size={76} />}
          <Text>{metaLine(next.person, next.last)}</Text>
          {next.person.priorContext ? <Text numberOfLines={3}>{next.person.priorContext}</Text> : null}
          <Button
            label="Notes and history"
            accessibilityLabel={`Notes and history for ${next.person.name}`}
            accessibilityHint="Opens Prior context and Conversations"
            onPress={() => router.push(`/person/${next.person.id}`)}
          />
          {next.person.phone ? (
            <Button
              label={`Call ${callName(next.person.name)}`}
              accessibilityHint="Touch and hold for FaceTime"
              onPress={() => call(next.person)}
              onLongPress={() => router.push({ pathname: '/call/[id]', params: { id: next.person.id } })}
            />
          ) : (
            <>
              <Button
                label="Add number"
                accessibilityLabel={`Add a number for ${callName(next.person.name)}`}
                onPress={() => router.push({ pathname: '/number/[id]', params: { id: next.person.id } })}
              />
              <Button
                label="Log a Conversation"
                onPress={() => router.push({ pathname: '/check/[id]', params: { id: next.person.id, log: '1' } })}
              />
            </>
          )}
          <Button
            label="Snooze"
            accessibilityLabel={`Snooze ${callName(next.person.name)}`}
            onPress={() => router.push(`/snooze/${next.person.id}`)}
          />
        </View>
      ) : people.length === 0 ? (
        <View style={styles.section}>
          <Text accessibilityRole="header">Add people</Text>
          <Text>Add the people you want to keep up with, and Kenna will show who to call next.</Text>
          <Button label="Add from Contacts" onPress={() => router.push('/add-people')} />
        </View>
      ) : (
        <View style={styles.section}>
          <Text accessibilityRole="header">All clear</Text>
          <Text>{snoozedCount > 0 ? `Nobody is due today · ${snoozedCount} snoozed` : 'Nobody is due today.'}</Text>
        </View>
      )}

      {comingUp.length > 0 && (
        <View style={styles.section}>
          <Text accessibilityRole="header">Coming up</Text>
          {comingUp.map(row)}
          {waiting.length > comingUp.length && (
            <Button label="See all" accessibilityLabel="See all People" onPress={() => router.navigate('/people')} />
          )}
        </View>
      )}

      {rest.length > 0 && (
        <View style={styles.section}>
          <Text accessibilityRole="header">Also due</Text>
          {rest.map(row)}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 24 },
  section: { gap: 8 },
  row: { minHeight: 44, paddingVertical: 4, justifyContent: 'center' },
});
