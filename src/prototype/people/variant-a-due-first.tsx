// PROTOTYPE A: one list split by where each Person stands. Due, then Coming up, then Snoozed.
import { CaretRight } from 'phosphor-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { upcoming, type Standing } from '@/domain/people';
import { useStore } from '@/store';
import { colors, radius, spacing, useColors } from '@/theme';

import { AddButton, Empty, openPerson, pressed, status } from './shared';

export function VariantA() {
  const { people, conversations, today } = useStore();
  const c = useColors();
  if (people.length === 0) return <ScrollView contentContainerStyle={styles.content}><Empty /></ScrollView>;

  const all = upcoming(people, conversations, today);
  const sections = [
    { title: 'Due', rows: all.filter((s) => !s.snoozed && s.daysOver >= 0) },
    { title: 'Coming up', rows: all.filter((s) => !s.snoozed && s.daysOver < 0) },
    { title: 'Snoozed', rows: all.filter((s) => s.snoozed) },
  ].filter((s) => s.rows.length > 0);

  const row = (s: Standing) => (
    <Pressable
      key={s.person.id}
      onPress={() => openPerson(s.person.id)}
      accessibilityRole="button"
      accessibilityLabel={`${s.person.name}, ${s.person.label}, ${status(s)}`}
      style={(p) => [styles.row, pressed(p)]}>
      <View style={styles.grow}>
        <Text variant="headline">{s.person.name}</Text>
        <Text variant="subhead">
          {s.person.label} · {status(s)}
        </Text>
      </View>
      <Photo source={s.person.photo} size={40} style={styles.photo} />
      <CaretRight size={16} color={c.quiet} />
    </Pressable>
  );

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header" style={styles.grow}>
          People
        </Text>
        <AddButton compact />
      </View>
      {sections.map((sec) => (
        <View key={sec.title}>
          <Text variant="footnote" accessibilityRole="header" style={styles.sectionHead}>
            {sec.title} · {sec.rows.length}
          </Text>
          {sec.rows.map(row)}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 120, gap: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
  sectionHead: { paddingBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 64, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  photo: { borderRadius: radius.full },
});
