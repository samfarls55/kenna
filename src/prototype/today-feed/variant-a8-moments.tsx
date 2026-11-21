// PROTOTYPE A8 · Moments: the screen splits by Kenna's two moments.
// Top row (optional) = after a call: People you recently talked with; tap to add or read the note.
// Feed = before a call: the numbered queue, #1 larger, with labeled Snooze / Notes / Call.
import { MoonStars, NotePencil, Phone, PhonePlus, type Icon } from 'phosphor-react-native';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { daysBetween, shortDate, type Standing } from '@/domain/people';
import { colors, motion, radius, spacing, useColors } from '@/theme';

import { firstName, useFeed } from './feed';
import { Avatar } from './variant-a7-calm';

const RECENT_DAYS = 30;

function lastTalked(s: Standing): string {
  return s.last ? `Last talked ${shortDate(s.last.date)}` : 'New';
}

/** Small pill: icon and label side by side. */
function Pill({ icon: Glyph, label, onPress, main, ghost }: { icon: Icon; label: string; onPress: () => void; main?: boolean; ghost?: boolean }) {
  const c = useColors();
  const ink = main ? c.onAccent : c.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.pill, main && styles.pillMain, ghost && styles.pillGhost, pressed && styles.pressed]}>
      <Glyph size={ghost ? 18 : 20} weight={main ? 'duotone' : 'regular'} color={ink} />
      <Text variant={ghost ? 'footnote' : 'headline'} style={[{ color: ghost ? c.secondaryText : ink }, !ghost && styles.pillLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function VariantA8({ row }: { row: boolean }) {
  const f = useFeed();

  const recent = f.people
    .flatMap((p) => {
      const last = f.conversations.filter((x) => x.personId === p.id).sort((a, b) => b.date.localeCompare(a.date))[0];
      return last && daysBetween(last.date, f.today) <= RECENT_DAYS ? [{ person: p, last }] : [];
    })
    .sort((a, b) => b.last.date.localeCompare(a.last.date));

  const entry = (s: Standing, i: number, faded: boolean) => {
    const first = i === 0 && !faded;
    const p = s.person;
    return (
      <Animated.View key={p.id} entering={FadeIn.duration(motion.base).delay(150 + i * 50)} style={[styles.post, i === 0 && styles.postFirst, faded && styles.faded]}>
        <Pressable onPress={() => f.open(p)} style={styles.who}>
          <Text variant="title" style={styles.num}>
            {faded ? '' : i + 1}
          </Text>
          <Avatar person={p} size={first ? 56 : 40} photos={f.photos} />
          <View style={styles.grow}>
            <Text variant={first ? 'title' : 'headline'} numberOfLines={2}>
              {p.name}
            </Text>
            <Text variant="footnote">{lastTalked(s)}</Text>
          </View>
        </Pressable>
        <View style={styles.indent}>
          {p.priorContext ? (
            <Text variant="callout" numberOfLines={first ? undefined : 3}>
              {p.priorContext}
            </Text>
          ) : null}
          {!faded && (
            <View style={styles.pills}>
              <Pill icon={p.phone ? Phone : PhonePlus} label={p.phone ? `Call ${firstName(p.name)}` : 'Add number'} main={first} onPress={() => f.reach(p)} />
              <Pill icon={NotePencil} label="Notes" ghost onPress={() => f.open(p)} />
              <Pill icon={MoonStars} label="Snooze" ghost onPress={() => f.snooze(p)} />
            </View>
          )}
        </View>
      </Animated.View>
    );
  };

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      {row && recent.length > 0 && (
        <View style={styles.section}>
          <Text variant="footnote" style={styles.pad}>
            Recently talked
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {recent.map(({ person, last }, i) => (
              <Animated.View key={person.id} entering={FadeInDown.duration(motion.base).delay(i * 60)}>
                <Pressable onPress={() => router.push(`/conversation/${last.id}`)} style={styles.circleWrap}>
                  <View style={styles.ring}>
                    <Avatar person={person} size={60} photos={f.photos} />
                  </View>
                  <Text variant="footnote" numberOfLines={1} style={styles.circleName}>
                    {firstName(person.name)}
                  </Text>
                </Pressable>
              </Animated.View>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.section}>
        {row && (
          <Text variant="footnote" style={styles.pad}>
            Up next
          </Text>
        )}
        <View style={styles.feed}>
          {f.due.map((s, i) => entry(s, i, false))}
          {f.later.slice(0, 3).map((s, i) => entry(s, f.due.length + i, true))}
        </View>
      </View>
    </ScrollView>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;

const styles = StyleSheet.create({
  content: { paddingTop: spacing.md, paddingBottom: spacing.xxl * 3, gap: spacing.lg },
  grow: { flex: 1 },
  pad: { paddingHorizontal: spacing.md },
  faded: { opacity: 0.55 },
  pressed: { opacity: 0.6 },
  section: { gap: spacing.sm },

  row: { paddingHorizontal: spacing.md, gap: spacing.md },
  circleWrap: { width: 68, alignItems: 'center', gap: spacing.xs },
  ring: { padding: 2, borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.quiet },
  circleName: { color: colors.text },

  feed: { paddingHorizontal: spacing.md },
  post: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  postFirst: { borderTopWidth: 0, paddingTop: 0 },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  num: { width: 22, fontSize: 22, color: colors.secondaryText },
  indent: { gap: spacing.sm, paddingLeft: 22 + spacing.sm },
  pills: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: spacing.md, borderRadius: radius.full, backgroundColor: colors.surface },
  pillMain: { backgroundColor: colors.accent },
  pillGhost: { height: 40, paddingHorizontal: spacing.xs, backgroundColor: 'transparent' },
  pillLabel: { fontSize: 15 },
});
