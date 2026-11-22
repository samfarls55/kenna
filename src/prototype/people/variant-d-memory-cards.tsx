// PROTOTYPE D: A to Z with search. Each Person is a card that leads with their Prior context,
// since memory is Kenna's main job. Find someone, see what to remember, tap in.
import { MagnifyingGlass } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { standing } from '@/domain/people';
import { useStore } from '@/store';
import { colors, radius, spacing, useColors } from '@/theme';

import { AddButton, Empty, openPerson, pressed, status } from './shared';

export function VariantD() {
  const { people, conversations, today } = useStore();
  const c = useColors();
  const [query, setQuery] = useState('');
  if (people.length === 0) return <ScrollView contentContainerStyle={styles.content}><Empty /></ScrollView>;

  const q = query.trim().toLowerCase();
  const shown = people
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.priorContext.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => standing(p, conversations, today));
  const letters = [...new Set(shown.map((s) => s.person.name[0].toUpperCase()))];

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>
      <Text variant="title" accessibilityRole="header">
        People
      </Text>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <MagnifyingGlass size={18} color={c.quiet} />
          <TextField
            value={query}
            onChangeText={setQuery}
            placeholder="Names or notes"
            accessibilityLabel="Search People"
            clearButtonMode="while-editing"
            style={styles.field}
          />
        </View>
        <AddButton compact />
      </View>

      {shown.length === 0 && <Text variant="subhead">No one matches.</Text>}
      {letters.map((letter) => (
        <View key={letter} style={styles.group}>
          <Text variant="footnote" accessibilityRole="header">
            {letter}
          </Text>
          {shown
            .filter((s) => s.person.name[0].toUpperCase() === letter)
            .map((s) => (
              <Pressable
                key={s.person.id}
                onPress={() => openPerson(s.person.id)}
                accessibilityRole="button"
                accessibilityLabel={`${s.person.name}, ${s.person.label}, ${status(s)}. ${s.person.priorContext}`}
                style={(p) => [styles.card, pressed(p)]}>
                <View style={styles.cardHead}>
                  <View style={styles.grow}>
                    <Text variant="headline">{s.person.name}</Text>
                    <Text variant="subhead">
                      {s.person.label} · {status(s)}
                    </Text>
                  </View>
                  <Photo source={s.person.photo} size={44} style={styles.photo} />
                </View>
                {s.person.priorContext ? (
                  <Text variant="callout" numberOfLines={2}>
                    {s.person.priorContext}
                  </Text>
                ) : null}
              </Pressable>
            ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 120, gap: spacing.lg },
  grow: { flex: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.surface },
  field: { flex: 1, paddingVertical: spacing.sm },
  group: { gap: spacing.sm },
  card: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: colors.surface },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  photo: { borderRadius: radius.full },
});
