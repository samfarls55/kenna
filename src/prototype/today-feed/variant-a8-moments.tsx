// PROTOTYPE A8 · Moments: the screen splits by Kenna's two moments.
// Top row (optional) = after a call: People you recently talked with; tap to add or read the note.
// Feed = before a call: the numbered queue, #1 larger, with labeled Snooze / Notes / Call.
import { MoonStars, NotePencil, Phone, PhonePlus, type Icon } from 'phosphor-react-native';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { dayDate, daysBetween, shortDate, type Person, type Standing } from '@/domain/people';
import { colors, motion, palettes, radius, spacing, useColors } from '@/theme';

import { firstName, useFeed } from './feed';
import { Avatar } from './variant-a7-calm';

const RECENT_DAYS = 30;

function lastTalked(s: Standing): string {
  return s.last ? `Last talked ${shortDate(s.last.date)}` : 'New';
}

/** Icon over a small label, like the buttons on an iOS contact card. */
function LabeledIcon({ icon: Glyph, label, onPress, big, main }: { icon: Icon; label: string; onPress: () => void; big?: boolean; main?: boolean }) {
  const c = useColors();
  const ink = main ? c.onAccent : c.text;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [big ? styles.bigBtn : styles.smallBtn, main && styles.mainBtn, pressed && styles.pressed]}>
      <Glyph size={big ? 24 : 22} weight={main ? 'duotone' : 'regular'} color={ink} />
      <Text variant="footnote" style={{ color: big ? ink : c.secondaryText }}>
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

  const actions = (p: Person, big: boolean) => [
    <LabeledIcon key="s" icon={MoonStars} label="Snooze" big={big} onPress={() => f.snooze(p)} />,
    <LabeledIcon key="n" icon={NotePencil} label="Notes" big={big} onPress={() => f.open(p)} />,
    <LabeledIcon key="c" icon={p.phone ? Phone : PhonePlus} label={p.phone ? 'Call' : 'Add number'} big={big} main={big} onPress={() => f.reach(p)} />,
  ];

  const lead = (s: Standing) => (
    <Animated.View key={s.person.id} entering={FadeIn.duration(motion.slow)} style={styles.lead}>
      <Pressable onPress={() => f.open(s.person)} style={styles.leadHead}>
        <Text variant="title" style={styles.num}>
          1
        </Text>
        <Avatar person={s.person} size={64} photos={f.photos} />
        <View style={styles.grow}>
          <Text variant="title">{s.person.name}</Text>
          <Text variant="footnote">{lastTalked(s)}</Text>
        </View>
      </Pressable>
      <View style={styles.indent}>
        {s.person.priorContext ? <Text variant="callout">{s.person.priorContext}</Text> : null}
        <View style={styles.bigRow}>{actions(s.person, true)}</View>
      </View>
    </Animated.View>
  );

  const post = (s: Standing, i: number, faded: boolean) => (
    <Animated.View key={s.person.id} entering={FadeIn.duration(motion.base).delay(200 + i * 50)} style={[styles.post, faded && styles.faded]}>
      <View style={styles.postHead}>
        <Pressable onPress={() => f.open(s.person)} style={styles.who}>
          <Text variant="title" style={styles.num}>
            {faded ? '' : i + 1}
          </Text>
          <Avatar person={s.person} size={40} photos={f.photos} />
          <View style={styles.grow}>
            <Text variant="headline" numberOfLines={2}>
              {s.person.name}
            </Text>
            <Text variant="footnote">{lastTalked(s)}</Text>
          </View>
        </Pressable>
        {!faded && <View style={styles.smallRow}>{actions(s.person, false)}</View>}
      </View>
      {s.person.priorContext ? (
        <Text variant="callout" numberOfLines={3} style={styles.indent}>
          {s.person.priorContext}
        </Text>
      ) : null}
    </Animated.View>
  );

  const [first, ...rest] = f.due;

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
                <Pressable onPress={() => router.push(`/conversation/${last.id}`)} style={styles.tile}>
                  <Avatar person={person} photos={f.photos} />
                  <View style={[StyleSheet.absoluteFill, styles.scrim]} />
                  {!last.note && (
                    <View style={styles.addNote}>
                      <NotePencil size={14} color={ink.background} />
                      <Text variant="footnote" style={{ color: ink.background }}>
                        Add note
                      </Text>
                    </View>
                  )}
                  <View>
                    <Text variant="headline" style={styles.onPhoto} numberOfLines={1}>
                      {firstName(person.name)}
                    </Text>
                    <Text variant="footnote" style={styles.onPhoto}>
                      {last.date === f.today ? 'Today' : dayDate(last.date).split(',')[0] + ', ' + shortDate(last.date)}
                    </Text>
                  </View>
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
          {first && lead(first)}
          {rest.map((s, i) => post(s, i + 1, false))}
          {f.later.slice(0, 3).map((s, i) => post(s, f.due.length + i, true))}
        </View>
      </View>
    </ScrollView>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;
const ink = palettes.dark;

const styles = StyleSheet.create({
  content: { paddingTop: spacing.md, paddingBottom: spacing.xxl * 3, gap: spacing.lg },
  grow: { flex: 1 },
  pad: { paddingHorizontal: spacing.md },
  faded: { opacity: 0.55 },
  pressed: { opacity: 0.6 },
  section: { gap: spacing.sm },

  row: { paddingHorizontal: spacing.md, gap: spacing.sm },
  tile: { ...card, width: 96, height: 128, overflow: 'hidden', justifyContent: 'space-between', padding: spacing.sm, backgroundColor: colors.surface },
  scrim: { backgroundColor: 'rgba(35,38,43,0.3)' },
  onPhoto: { color: ink.text },
  addNote: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.full, backgroundColor: ink.text },

  feed: { paddingHorizontal: spacing.md },
  lead: { gap: spacing.md, paddingBottom: spacing.lg },
  leadHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bigRow: { flexDirection: 'row', gap: spacing.sm },
  bigBtn: { ...card, flex: 1, minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.surface },
  mainBtn: { backgroundColor: colors.accent },

  post: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  num: { width: 22, fontSize: 22, color: colors.secondaryText },
  indent: { gap: spacing.md, paddingLeft: 22 + spacing.sm },
  smallRow: { flexDirection: 'row', gap: 2 },
  smallBtn: { width: 52, alignItems: 'center', gap: 2, paddingVertical: spacing.xs },
});
