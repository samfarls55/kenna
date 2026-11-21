// PROTOTYPE A1 · Badges: Stories, but every tile wears its status ("18d late", "Due today")
// and Next up is a double-wide tile. The feed is the call queue, in order.
import { Image } from 'expo-image';
import { CaretRight, MoonStars, NotePencil, Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { shortDate, type Standing } from '@/domain/people';
import { colors, motion, palettes, radius, spacing, useColors } from '@/theme';

import { firstName, late, since, useFeed } from './feed';
import { StoryViewer } from './variant-a-stories';

export function Badge({ daysOver, onPhoto }: { daysOver: number; onPhoto?: boolean }) {
  const over = daysOver > 0;
  return (
    <View style={[styles.badge, over ? styles.badgeLate : onPhoto ? styles.badgeOnPhoto : styles.badgeToday]}>
      <Text variant="footnote" style={over ? styles.badgeLateText : onPhoto ? { color: ink.background } : styles.badgeText}>
        {late(daysOver)}
      </Text>
    </View>
  );
}

export function VariantA1() {
  const f = useFeed();
  const c = useColors();
  const [story, setStory] = useState<number | null>(null);

  const post = (s: Standing, i: number, faded = false) => {
    const notes = f.notesFor(s.person.id, 1);
    return (
      <Animated.View key={s.person.id} entering={FadeIn.duration(motion.base).delay(200 + i * 50)} style={[styles.post, faded && styles.faded]}>
        <Pressable onPress={() => (faded ? f.open(s.person) : setStory(i))} style={styles.postHead}>
          <Text variant="headline" style={styles.order}>
            {faded ? '·' : i + 1}
          </Text>
          {f.photos && <Photo source={s.person.photo} size={36} style={styles.avatar} />}
          <View style={styles.grow}>
            <Text variant="headline">{s.person.name}</Text>
            <Text variant="footnote">
              {s.person.label} · {since(s, f.today)}
            </Text>
          </View>
          <Badge daysOver={s.daysOver} />
        </Pressable>
        {s.person.priorContext ? <Text variant="callout">{s.person.priorContext}</Text> : null}
        {notes.map((n) => (
          <Text key={n.id} variant="subhead" style={styles.last}>
            {shortDate(n.date)} · {n.note}
          </Text>
        ))}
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
      </Animated.View>
    );
  };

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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {f.due.map((s, i) => {
            const photo = !!(f.photos && s.person.photo);
            return (
              <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(i * 60)}>
                <Pressable onPress={() => setStory(i)} style={[styles.tile, i === 0 && styles.tileNext]}>
                  {photo && <Image source={s.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
                  {photo && <View style={[StyleSheet.absoluteFill, styles.scrim]} />}
                  <Badge daysOver={s.daysOver} onPhoto={!!photo} />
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

        <View style={styles.feed}>
          <Text variant="headline">Call in this order</Text>
          {f.due.map((s, i) => post(s, i))}
          {f.later.length > 0 && (
            <Text variant="headline" style={styles.laterHead}>
              Coming up
            </Text>
          )}
          {f.later.slice(0, 3).map((s, i) => post(s, f.due.length + i, true))}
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
  faded: { opacity: 0.6 },
  check: { ...card, marginHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', minHeight: 56, padding: spacing.md, backgroundColor: colors.surface },

  row: { paddingHorizontal: spacing.md, gap: spacing.sm },
  tile: { ...card, width: 104, height: 148, overflow: 'hidden', justifyContent: 'space-between', padding: spacing.sm, backgroundColor: colors.surface },
  tileNext: { width: 200, borderWidth: 3, borderColor: colors.accent },
  scrim: { backgroundColor: 'rgba(35,38,43,0.35)' },
  tileFoot: { gap: 2 },
  tileName: { fontSize: 20, lineHeight: 24 },
  nextLabel: { color: colors.text },
  onPhoto: { color: ink.text },

  badge: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full },
  badgeLate: { backgroundColor: colors.text },
  badgeLateText: { color: colors.background },
  badgeToday: { borderWidth: 1.5, borderColor: colors.text },
  badgeOnPhoto: { backgroundColor: ink.text },
  badgeText: { color: colors.text },

  feed: { paddingHorizontal: spacing.md, gap: 0 },
  laterHead: { marginTop: spacing.lg },
  post: { gap: spacing.sm, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  order: { width: 18, color: colors.secondaryText },
  avatar: { borderRadius: radius.full },
  last: { paddingLeft: spacing.sm, borderLeftWidth: 2, borderColor: colors.surface },
  postActions: { flexDirection: 'row', gap: spacing.lg },
  postAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
