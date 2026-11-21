// PROTOTYPE A3 · Hero: Next up is an open story on the page, with how late it is in big
// numerals and the queue's story bars across its top. The rest follow as numbered tiles,
// then each Person's notes in call order.
import { Image } from 'expo-image';
import { CaretRight, MoonStars, Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { shortDate } from '@/domain/people';
import { colors, motion, palettes, radius, spacing, useColors } from '@/theme';

import { firstName, late, since, useFeed } from './feed';
import { StoryViewer } from './variant-a-stories';

export function VariantA3() {
  const f = useFeed();
  const c = useColors();
  const [story, setStory] = useState<number | null>(null);
  const [next, ...rest] = f.due;
  const photo = !!(next && f.photos && next.person.photo);

  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        {f.checking && (
          <Pressable onPress={() => f.check(f.checking!)} style={styles.check}>
            <Text variant="headline" style={styles.grow}>
              Did you talk to {firstName(f.checking.name)}?
            </Text>
            <CaretRight size={16} color={c.quiet} />
          </Pressable>
        )}

        {next && (
          <Animated.View entering={FadeIn.duration(motion.slow)} style={styles.hero}>
            {photo && <Image source={next.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
            <View style={[StyleSheet.absoluteFill, photo ? styles.scrim : styles.plain]} />
            <View style={styles.bars}>
              {f.due.map((s, i) => (
                <View key={s.person.id} style={[styles.bar, i === 0 && styles.barOn]} />
              ))}
            </View>
            <Pressable onPress={() => setStory(0)} style={styles.heroBody}>
              <View style={styles.lateRow}>
                <Text variant="largeTitle" style={styles.bigNum}>
                  {next.daysOver > 0 ? next.daysOver : 'Today'}
                </Text>
                {next.daysOver > 0 && (
                  <Text variant="headline" style={styles.onDark}>
                    days{'\n'}late
                  </Text>
                )}
              </View>
              <Text variant="footnote" style={styles.dim}>
                Next up · {next.person.label} · {since(next, f.today)}
              </Text>
              <Text variant="largeTitle" style={styles.onDark}>
                {next.person.name}
              </Text>
              {next.person.priorContext ? (
                <Text variant="callout" numberOfLines={3} style={styles.onDark}>
                  {next.person.priorContext}
                </Text>
              ) : null}
            </Pressable>
            <View style={styles.heroActions}>
              <Pressable onPress={() => f.snooze(next.person)} style={styles.ghost}>
                <MoonStars size={22} color={ink.text} />
              </Pressable>
              <Pressable onPress={() => f.reach(next.person)} style={styles.call}>
                <Phone size={22} weight="duotone" color={ink.onAccent} />
                <Text variant="headline" style={{ color: ink.onAccent }}>
                  {next.person.phone ? `Call ${firstName(next.person.name)}` : 'Add number'}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        )}

        {rest.length > 0 && (
          <View style={styles.section}>
            <Text variant="headline" style={styles.pad}>
              Then
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
              {rest.map((s, i) => (
                <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(200 + i * 60)}>
                  <Pressable onPress={() => setStory(i + 1)} style={styles.tile}>
                    <Text variant="largeTitle" style={styles.tileNum}>
                      {i + 2}
                    </Text>
                    <View>
                      <Text variant="headline" numberOfLines={1}>
                        {firstName(s.person.name)}
                      </Text>
                      <Text variant="footnote" style={s.daysOver > 0 ? { color: c.text } : undefined}>
                        {late(s.daysOver)}
                      </Text>
                    </View>
                  </Pressable>
                </Animated.View>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.feed}>
          {f.due.map((s, i) => {
            const notes = f.notesFor(s.person.id, 2);
            return (
              <Pressable key={s.person.id} onPress={() => f.open(s.person)} style={styles.post}>
                <View style={styles.postHead}>
                  <Text variant="footnote" style={styles.num}>
                    {i + 1}
                  </Text>
                  {f.photos && <Photo source={s.person.photo} size={28} style={styles.avatar} />}
                  <Text variant="headline" style={styles.grow}>
                    {s.person.name}
                  </Text>
                  <Text variant="footnote">{late(s.daysOver)}</Text>
                </View>
                {notes.length ? (
                  notes.map((n) => (
                    <View key={n.id} style={styles.note}>
                      <Text variant="footnote">{shortDate(n.date)}</Text>
                      <Text variant="callout">{n.note}</Text>
                    </View>
                  ))
                ) : (
                  <Text variant="subhead">No notes yet</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <StoryViewer stories={f.due} index={story} onIndex={setStory} />
    </>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;
const ink = palettes.dark;

const styles = StyleSheet.create({
  content: { paddingTop: spacing.md, paddingBottom: spacing.xxl * 3, gap: spacing.lg },
  grow: { flex: 1 },
  pad: { paddingHorizontal: spacing.md },
  check: { ...card, marginHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', minHeight: 56, padding: spacing.md, backgroundColor: colors.surface },

  hero: { ...card, marginHorizontal: spacing.md, minHeight: 440, overflow: 'hidden', padding: spacing.md, justifyContent: 'space-between', gap: spacing.md },
  scrim: { backgroundColor: 'rgba(35,38,43,0.6)' },
  plain: { backgroundColor: ink.surface },
  bars: { flexDirection: 'row', gap: spacing.xs },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(242,237,228,0.25)' },
  barOn: { backgroundColor: ink.text },
  heroBody: { flex: 1, justifyContent: 'flex-end', gap: spacing.sm },
  lateRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  bigNum: { color: ink.text, fontSize: 88, lineHeight: 92 },
  onDark: { color: ink.text },
  dim: { color: ink.secondaryText },
  heroActions: { flexDirection: 'row', gap: spacing.sm },
  ghost: { ...card, width: 56, height: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(242,237,228,0.12)' },
  call: { ...card, flex: 1, height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: ink.accent },

  section: { gap: spacing.sm },
  row: { paddingHorizontal: spacing.md, gap: spacing.sm },
  tile: { ...card, width: 112, height: 120, padding: spacing.sm, justifyContent: 'space-between', backgroundColor: colors.surface },
  tileNum: { fontSize: 40, lineHeight: 44 },

  feed: { paddingHorizontal: spacing.md },
  post: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  num: { width: 16 },
  avatar: { borderRadius: radius.full },
  note: { gap: 2, paddingLeft: spacing.sm, borderLeftWidth: 2, borderColor: colors.surface },
});
