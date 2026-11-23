import { router } from 'expo-router';
import { CaretRight, PencilSimple, UserPlus } from 'phosphor-react-native';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Photo } from '@/components/photo';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { dayDate, dueText, LABELS, upcoming } from '@/domain/people';
import { useStore } from '@/store';
import { colors, radius, spacing, useColors } from '@/theme';

const pressed = ({ pressed }: { pressed: boolean }) => pressed && styles.pressed;

/** Everyone, grouped by Label. Each group shows its Rhythm, which opens a sheet to change it. */
export default function PeopleScreen() {
  const { people, conversations, today, labelRhythms } = useStore();
  const c = useColors();
  const all = upcoming(people, conversations, today);

  return (
    <Scroll contentContainerStyle={styles.content}>
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header" style={styles.grow}>
          People
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add people"
          onPress={() => router.push('/add-people')}
          style={(s) => [styles.add, pressed(s)]}>
          <UserPlus size={20} weight="duotone" color={c.onAccent} />
        </Pressable>
      </View>

      {people.length === 0 && <Text variant="subhead">No people yet</Text>}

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
                style={(s) => [styles.rhythm, pressed(s)]}>
                <Text variant="footnote">every {rhythm} days</Text>
                <PencilSimple size={14} color={c.secondaryText} />
              </Pressable>
            </View>
            <View style={styles.card}>
              {rows.map((s, i) => {
                const status = s.snoozed ? `snoozed until ${dayDate(s.person.snoozedUntil!)}` : dueText(s.daysOver);
                const own = s.person.ownRhythm ? ` · every ${s.person.rhythmDays} days` : '';
                return (
                  <Fragment key={s.person.id}>
                    {i > 0 && <View style={styles.divider} />}
                    <Pressable
                      onPress={() => router.push(`/person/${s.person.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`${s.person.name}, ${status}${own}`}
                      accessibilityHint="Opens notes and history"
                      style={(p) => [styles.row, pressed(p)]}>
                      <Photo name={s.person.name} source={s.person.photo} size={40} />
                      <View style={styles.grow}>
                        <Text>{s.person.name}</Text>
                        <Text variant="subhead">
                          {status}
                          {own}
                        </Text>
                      </View>
                      <CaretRight size={16} color={c.quiet} />
                    </Pressable>
                  </Fragment>
                );
              })}
            </View>
          </View>
        );
      })}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xxl, gap: spacing.lg },
  grow: { flex: 1 },
  pressed: { opacity: 0.6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  add: { width: 44, height: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  group: { gap: spacing.sm },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs },
  rhythm: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  card: { borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: colors.surface, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: spacing.md, backgroundColor: colors.quiet },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 60, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
