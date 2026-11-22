// PROTOTYPE: small pieces the People variants share. Throw away with the variants.
import { router } from 'expo-router';
import { UserPlus } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { dayDate, dueText, type Standing } from '@/domain/people';
import { colors, radius, spacing, useColors } from '@/theme';

export const pressed = ({ pressed }: { pressed: boolean }) => pressed && { opacity: 0.6 };

export const status = (s: Standing) =>
  s.snoozed ? `snoozed until ${dayDate(s.person.snoozedUntil!)}` : dueText(s.daysOver);

export const openPerson = (id: string) => router.push(`/person/${id}`);
export const addPeople = () => router.push('/add-people');

/** The screen's one accent element. */
export function AddButton({ compact }: { compact?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add people"
      onPress={addPeople}
      style={(s) => [compact ? styles.compact : styles.full, pressed(s)]}>
      <UserPlus size={compact ? 20 : 24} weight="duotone" color={c.onAccent} />
      {!compact && (
        <Text variant="headline" style={{ color: colors.onAccent }}>
          Add people
        </Text>
      )}
    </Pressable>
  );
}

export function Empty() {
  return (
    <View style={{ gap: spacing.md }}>
      <Text variant="title" accessibilityRole="header">
        People
      </Text>
      <Text variant="subhead">Nobody yet.</Text>
      <AddButton />
    </View>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;

const styles = StyleSheet.create({
  full: { ...card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 56, paddingHorizontal: spacing.md, backgroundColor: colors.accent },
  compact: { width: 44, height: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
});
