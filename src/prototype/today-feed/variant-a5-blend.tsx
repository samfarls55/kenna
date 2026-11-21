// PROTOTYPE A5 · Blend: A1's story row (badges, a double-wide Next up) over A4's feed,
// numbered in call order like A1. No section heading.
import { Image } from 'expo-image';
import { CaretRight, MoonStars, NotePencil, Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { shortDate, type Standing } from '@/domain/people';
import { colors, motion, palettes, radius, spacing, useColors } from '@/theme';

import { firstName, late, useFeed } from './feed';
import { StoryViewer } from './variant-a-stories';
import { Badge } from './variant-a1-badges';
import { Meter } from './variant-a4-meters';

/** A4's post format with A1's numbers, in call order. Tapping a head opens that story. */
export function QueueFeed({ onStory }: { onStory: (i: number) => void }) {
  const f = useFeed();
  const c = useColors();

  const post = (s: Standing, i: number, faded: boolean) => {
    const note = f.notesFor(s.person.id, 1)[0];
    return (
      <Animated.View key={s.person.id} entering={FadeIn.duration(motion.base).delay(200 + i * 50)} style={[styles.post, faded && styles.faded]}>
        <Pressable onPress={() => (faded ? f.open(s.person) : onStory(i))} style={styles.postHead}>
          <Text variant="title" style={styles.num}>
            {faded ? '' : i + 1}
          </Text>
          {f.photos && <Photo source={s.person.photo} size={40} style={styles.avatar} />}
          <View style={styles.grow}>
            <View style={styles.nameRow}>
              <Text variant="headline" style={styles.grow}>
                {s.person.name}
              </Text>
              <Text variant="headline" style={s.daysOver > 0 ? undefined : { color: c.secondaryText }}>
                {late(s.daysOver)}
              </Text>
            </View>
            <Meter s={s} today={f.today} height={4} />
          </View>
        </Pressable>
        <View style={styles.indent}>
          {s.person.priorContext ? <Text variant="callout">{s.person.priorContext}</Text> : null}
          {note && (
            <Text variant="subhead">
              {shortDate(note.date)} · {note.note}
            </Text>
          )}
          {!faded && (
            <View style={styles.postActions}>
              <Pressable onPress={() => f.reach(s.person)} style={styles.postAction} hitSlop={8}>
                <Phone size={20} color={c.text} />
                <Text variant="footnote">{s.person.phone ? 'Call' : 'Add number'}</Text>
              </Pressable>
              <Pressable onPress={() => f.snooze(s.person)} style={styles.postAction} hitSlop={8}>
                <MoonStars size={20} color={c.text} />
                <Text variant="footnote">Snooze</Text>
              </Pressable>
              <Pressable onPress={() => f.open(s.person)} style={styles.postAction} hitSlop={8}>
                <NotePencil size={20} color={c.text} />
                <Text variant="footnote">{f.talks(s.person.id)} notes</Text>
              </Pressable>
            </View>
          )}
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={styles.feed}>
      {f.due.map((s, i) => post(s, i, false))}
      {f.later.slice(0, 3).map((s, i) => post(s, f.due.length + i, true))}
    </View>
  );
}

export function CheckRow() {
  const f = useFeed();
  const c = useColors();
  if (!f.checking) return null;
  return (
    <Pressable onPress={() => f.check(f.checking!)} style={styles.check}>
      <Text variant="headline" style={styles.grow}>
        Did you talk to {firstName(f.checking.name)}?
      </Text>
      <CaretRight size={16} color={c.quiet} />
    </Pressable>
  );
}

export function VariantA5() {
  const f = useFeed();
  const [story, setStory] = useState<number | null>(null);

  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <CheckRow />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {f.due.map((s, i) => {
            const photo = !!(f.photos && s.person.photo);
            return (
              <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(i * 60)}>
                <Pressable onPress={() => setStory(i)} style={[styles.tile, i === 0 && styles.tileNext]}>
                  {photo && <Image source={s.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
                  {photo && <View style={[StyleSheet.absoluteFill, styles.scrim]} />}
                  <Badge daysOver={s.daysOver} onPhoto={photo} />
                  <View style={styles.tileFoot}>
                    {i === 0 && (
                      <Text variant="footnote" style={photo ? styles.onPhoto : styles.nextLabel}>
                        Next up
                      </Text>
                    )}
                    <Text variant="title" style={[styles.tileName, photo && styles.onPhoto]} numberOfLines={2}>
                      {i === 0 ? s.person.name : firstName(s.person.name)}
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
        </ScrollView>
        <QueueFeed onStory={setStory} />
      </ScrollView>
      <StoryViewer stories={f.due} index={story} onIndex={setStory} />
    </>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;
const ink = palettes.dark;

export const styles = StyleSheet.create({
  content: { paddingTop: spacing.md, paddingBottom: spacing.xxl * 3, gap: spacing.lg },
  grow: { flex: 1 },
  faded: { opacity: 0.55 },
  check: { ...card, marginHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', minHeight: 56, padding: spacing.md, backgroundColor: colors.surface },

  row: { paddingHorizontal: spacing.md, gap: spacing.sm },
  tile: { ...card, width: 104, height: 148, overflow: 'hidden', justifyContent: 'space-between', padding: spacing.sm, backgroundColor: colors.surface },
  tileNext: { width: 200, borderWidth: 3, borderColor: colors.accent },
  scrim: { backgroundColor: 'rgba(35,38,43,0.4)' },
  tileFoot: { gap: spacing.xs },
  tileName: { fontSize: 20, lineHeight: 24 },
  nextLabel: { color: colors.text },
  onPhoto: { color: ink.text },

  feed: { paddingHorizontal: spacing.md },
  post: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  num: { width: 22, fontSize: 22, color: colors.secondaryText },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, marginBottom: spacing.xs },
  avatar: { borderRadius: radius.full },
  indent: { gap: spacing.sm, paddingLeft: 22 + spacing.sm },
  postActions: { flexDirection: 'row', gap: spacing.lg },
  postAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
