// PROTOTYPE B: grouped by Label, each group a card headed by its Rhythm. Tap the Rhythm to change it.
// Custom Rhythms show on the row.
import { router } from 'expo-router';
import { CaretRight, PencilSimple } from 'phosphor-react-native';
import { Fragment } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { upcoming, type Label } from '@/domain/people';
import { useStore } from '@/store';
import { colors, radius, spacing, useColors } from '@/theme';

import { AddButton, Empty, openPerson, pressed, status } from './shared';

const LABELS: Label[] = ['Family', 'Friends', 'Professional'];

export function VariantB() {
  const { people, conversations, today, labelRhythms } = useStore();
  const c = useColors();
  if (people.length === 0) return <ScrollView contentContainerStyle={styles.content}><Empty /></ScrollView>;

  const all = upcoming(people, conversations, today);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header" style={styles.grow}>
          People
        </Text>
        <AddButton compact />
      </View>
      {LABELS.map((label) => {
        const rows = all.filter((s) => s.person.label === label);
        if (rows.length === 0) return null;
        const rhythm = labelRhythms[label];
        return (
          <View key={label} style={styles.group}>
            <View style={styles.groupHead}>
              <Text variant="headline" accessibilityRole="header" style={styles.grow}>
                {label}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${label} Rhythm, every ${rhythm} days`}
                accessibilityHint="Opens a sheet to change it"
                onPress={() => router.push({ pathname: '/rhythm/[label]', params: { label } })}
                hitSlop={8}
                style={(p) => [styles.rhythm, pressed(p)]}>
                <Text variant="footnote">every {rhythm} days</Text>
                <PencilSimple size={14} color={c.secondaryText} />
              </Pressable>
            </View>
            <View style={styles.card}>
              {rows.map((s, i) => (
                <Fragment key={s.person.id}>
                  {i > 0 && <View style={styles.divider} />}
                  <Pressable
                    onPress={() => openPerson(s.person.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.person.name}, ${status(s)}`}
                    style={(p) => [styles.row, pressed(p)]}>
                    <Photo name={s.person.name} source={s.person.photo} size={40} />
                    <View style={styles.grow}>
                      <Text>{s.person.name}</Text>
                      <Text variant="subhead">
                        {status(s)}
                        {s.person.rhythmDays !== rhythm ? ` · every ${s.person.rhythmDays} days` : ''}
                      </Text>
                    </View>
                    <CaretRight size={16} color={c.quiet} />
                  </Pressable>
                </Fragment>
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 120, gap: spacing.lg },
  grow: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  group: { gap: spacing.sm },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs },
  rhythm: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 32, paddingHorizontal: spacing.sm + spacing.xs, borderRadius: radius.full, backgroundColor: colors.surface },
  card: { borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: colors.surface, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: spacing.md, backgroundColor: colors.quiet },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 60, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
