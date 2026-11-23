import { router, useLocalSearchParams } from 'expo-router';
import { Minus, Plus } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { LABELS, type Label } from '@/domain/people';
import { useStore } from '@/store';
import { colors, radius, spacing, useColors } from '@/theme';

const PRESETS = [
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
  { label: '2 months', days: 60 },
  { label: '3 months', days: 90 },
];

const pressed = ({ pressed }: { pressed: boolean }) => pressed && styles.pressed;

/** Change a Label's Rhythm. People with their own Rhythm keep it. */
export default function RhythmSheet() {
  const { label: param } = useLocalSearchParams<{ label: string }>();
  const label = LABELS.find((l) => l === param);
  return label ? <Editor label={label} /> : null;
}

function Editor({ label }: { label: Label }) {
  const { people, labelRhythms, setLabelRhythm } = useStore();
  const c = useColors();
  const current = labelRhythms[label];
  const [days, setDays] = useState(current);
  const step = (by: number) => setDays((d) => Math.min(365, Math.max(1, d + by)));
  const own = people.filter((p) => p.label === label && p.ownRhythm);
  const unit = days === 1 ? 'day' : 'days';

  return (
    <View style={styles.sheet}>
      <Text variant="title" accessibilityRole="header">
        {label}
      </Text>

      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="One day less"
          disabled={days <= 1}
          onPress={() => step(-1)}
          style={(s) => [styles.round, days <= 1 && styles.off, pressed(s)]}>
          <Minus size={22} color={c.text} />
        </Pressable>
        <View style={styles.value} accessible accessibilityLabel={`Every ${days} ${unit}`}>
          <Text variant="largeTitle">{days}</Text>
          <Text variant="footnote">{unit}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="One day more"
          disabled={days >= 365}
          onPress={() => step(1)}
          style={(s) => [styles.round, days >= 365 && styles.off, pressed(s)]}>
          <Plus size={22} color={c.text} />
        </Pressable>
      </View>

      <View style={styles.presets}>
        {PRESETS.map((p) => (
          <Pressable
            key={p.days}
            accessibilityRole="button"
            accessibilityState={{ selected: days === p.days }}
            onPress={() => setDays(p.days)}
            style={(s) => [styles.chip, days === p.days && styles.chipOn, pressed(s)]}>
            <Text variant="footnote" style={days === p.days && styles.chipOnText}>
              {p.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {own.length > 0 && (
        <Text variant="subhead">
          {own.map((p) => p.name).join(', ')} {own.length === 1 ? 'keeps their' : 'keep their'} own Rhythm.
        </Text>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: days === current }}
        disabled={days === current}
        onPress={() => {
          setLabelRhythm(label, days);
          router.back();
        }}
        style={(s) => [styles.save, days === current && styles.off, pressed(s)]}>
        <Text variant="headline" style={styles.onAccent}>
          Save
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: spacing.md, paddingTop: spacing.lg, gap: spacing.lg },
  pressed: { opacity: 0.6 },
  off: { opacity: 0.4 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  round: { width: 52, height: 52, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  value: { alignItems: 'center', minWidth: 88 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radius.full, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.text },
  chipOnText: { color: colors.background },
  save: { minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: colors.accent },
  onAccent: { color: colors.onAccent },
});
