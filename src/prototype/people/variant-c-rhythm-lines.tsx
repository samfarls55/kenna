// PROTOTYPE C: each row is a line showing how far through their Rhythm a Person is.
// Full line = due. The fill is days since the last Conversation over the Rhythm, so it stays explainable.
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { daysBetween, upcoming } from '@/domain/people';
import { useStore } from '@/store';
import { colors, radius, spacing } from '@/theme';

import { AddButton, Empty, openPerson, pressed, status } from './shared';

export function VariantC() {
  const { people, conversations, today } = useStore();
  if (people.length === 0) return <ScrollView contentContainerStyle={styles.content}><Empty /></ScrollView>;

  const all = upcoming(people, conversations, today);
  const due = all.filter((s) => !s.snoozed && s.daysOver >= 0).length;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <View style={styles.head}>
        <View style={styles.grow}>
          <Text variant="title" accessibilityRole="header">
            People
          </Text>
          <Text variant="subhead">
            {people.length} · {due} due
          </Text>
        </View>
        <AddButton compact />
      </View>

      <View style={styles.list}>
        {all.map((s) => {
          const since = daysBetween(s.last?.date ?? s.person.addedOn, today);
          const fill = Math.min(1, since / s.person.rhythmDays);
          return (
            <Pressable
              key={s.person.id}
              onPress={() => openPerson(s.person.id)}
              accessibilityRole="button"
              accessibilityLabel={`${s.person.name}, ${since} of ${s.person.rhythmDays} days, ${status(s)}`}
              style={(p) => [styles.row, s.snoozed && styles.snoozed, pressed(p)]}>
              <View style={styles.top}>
                <Photo source={s.person.photo} size={28} style={styles.photo} />
                <Text variant="headline" style={styles.grow} numberOfLines={1}>
                  {s.person.name}
                </Text>
                <Text variant="footnote">{status(s)}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${fill * 100}%` }]} />
              </View>
              <Text variant="footnote">
                {s.person.label} · {since} of {s.person.rhythmDays} days
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 120, gap: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
  list: { gap: spacing.lg },
  row: { gap: spacing.sm, minHeight: 44 },
  snoozed: { opacity: 0.5 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  photo: { borderRadius: radius.full },
  track: { height: 6, borderRadius: radius.full, backgroundColor: colors.surface, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.text },
});
