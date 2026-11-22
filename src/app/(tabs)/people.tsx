import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { PrototypeSwitcher } from '@/components/prototype-switcher';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { dayDate, dueText, upcoming } from '@/domain/people';
import { VariantA } from '@/prototype/people/variant-a-due-first';
import { VariantB } from '@/prototype/people/variant-b-labels';
import { VariantC } from '@/prototype/people/variant-c-rhythm-lines';
import { VariantD } from '@/prototype/people/variant-d-memory-cards';
import { useStore } from '@/store';

// PROTOTYPE: four takes on the People screen, switchable via ?variant= and the floating bar.
// "now" is the current bare screen, kept for comparison.
const VARIANTS = [
  { key: 'B', name: 'By Label', Screen: VariantB },
  { key: 'A', name: 'Due first', Screen: VariantA },
  { key: 'C', name: 'Rhythm lines', Screen: VariantC },
  { key: 'D', name: 'Memory cards + search', Screen: VariantD },
  { key: 'now', name: 'Current', Screen: Current },
];

export default function PeopleScreen() {
  const { variant = 'B' } = useLocalSearchParams<{ variant?: string }>();
  const { Screen } = VARIANTS.find((v) => v.key === variant) ?? VARIANTS[0];
  return (
    <View style={{ flex: 1 }}>
      <Screen />
      <PrototypeSwitcher variants={VARIANTS} current={variant} />
    </View>
  );
}

function Current() {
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
