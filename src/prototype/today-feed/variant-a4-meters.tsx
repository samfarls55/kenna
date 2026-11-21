// PROTOTYPE A4 · Meters: every story tile and post carries a Rhythm meter. The tick is
// the Rhythm; the fill is days since you talked. Past the tick means late, and how far
// past is visible at a glance. Feed runs in call order.
import { Image } from 'expo-image';
import { CaretRight, MoonStars, NotePencil, Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { daysBetween, shortDate, type Standing } from '@/domain/people';
import { colors, motion, palettes, radius, spacing, useColors } from '@/theme';

import { firstName, late, useFeed } from './feed';
import { StoryViewer } from './variant-a-stories';

/** Days since the last Conversation, and that as a share of a 2x-Rhythm scale. */
export function measure(s: Standing, today: string) {
  const days = daysBetween(s.last?.date ?? s.person.addedOn, today);
  return { days, fill: Math.min(days / s.person.rhythmDays, 2) / 2 };
}

export function Meter({ s, today, onPhoto, height = 6 }: { s: Standing; today: string; onPhoto?: boolean; height?: number }) {
  const { fill } = measure(s, today);
  const over = fill > 0.5;
  return (
    <View style={[styles.track, { height }, onPhoto && styles.trackOnPhoto]}>
      <View style={[styles.fillIn, { width: `${Math.min(fill, 0.5) * 100}%` }, onPhoto && styles.fillOnPhoto]} />
      {over && <View style={[styles.fillOver, { left: '50%', width: `${(fill - 0.5) * 100}%` }, onPhoto && styles.overOnPhoto]} />}
      <View style={[styles.tick, onPhoto && styles.tickOnPhoto]} />
    </View>
  );
}

export function VariantA4() {
  const f = useFeed();
  const c = useColors();
  const [story, setStory] = useState<number | null>(null);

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
            const { days } = measure(s, f.today);
            return (
              <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(i * 60)}>
                <Pressable onPress={() => setStory(i)} style={[styles.tile, i === 0 && styles.tileNext]}>
                  {photo && <Image source={s.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
                  {photo && <View style={[StyleSheet.absoluteFill, styles.scrim]} />}
                  <Text variant="footnote" style={photo ? styles.onPhoto : { color: c.text }}>
                    {i === 0 ? 'Next up' : `#${i + 1}`}
                  </Text>
                  <View style={styles.tileFoot}>
                    <Text variant="title" style={[styles.tileName, photo && styles.onPhoto]} numberOfLines={1}>
                      {firstName(s.person.name)}
                    </Text>
                    <Meter s={s} today={f.today} onPhoto={!!photo} />
                    <Text variant="footnote" style={photo ? styles.onPhoto : undefined}>
                      {days} of {s.person.rhythmDays} days
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
        </ScrollView>

        <View style={styles.feed}>
          {f.due.map((s, i) => {
            const note = f.notesFor(s.person.id, 1)[0];
            return (
              <Animated.View key={s.person.id} entering={FadeIn.duration(motion.base).delay(200 + i * 50)} style={styles.post}>
                <Pressable onPress={() => setStory(i)} style={styles.postHead}>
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
                {s.person.priorContext ? <Text variant="callout">{s.person.priorContext}</Text> : null}
                {note && (
                  <Text variant="subhead">
                    {shortDate(note.date)} · {note.note}
                  </Text>
                )}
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
              </Animated.View>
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
  check: { ...card, marginHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', minHeight: 56, padding: spacing.md, backgroundColor: colors.surface },

  row: { paddingHorizontal: spacing.md, gap: spacing.sm },
  tile: { ...card, width: 128, height: 168, overflow: 'hidden', justifyContent: 'space-between', padding: spacing.sm, backgroundColor: colors.surface },
  tileNext: { borderWidth: 3, borderColor: colors.accent },
  scrim: { backgroundColor: 'rgba(35,38,43,0.45)' },
  tileFoot: { gap: spacing.xs },
  tileName: { fontSize: 20, lineHeight: 24 },
  onPhoto: { color: ink.text },

  track: { width: '100%', borderRadius: radius.full, overflow: 'hidden', backgroundColor: colors.background },
  trackOnPhoto: { backgroundColor: 'rgba(242,237,228,0.25)' },
  fillIn: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.quiet },
  fillOnPhoto: { backgroundColor: 'rgba(242,237,228,0.6)' },
  fillOver: { position: 'absolute', top: 0, bottom: 0, backgroundColor: colors.text },
  overOnPhoto: { backgroundColor: ink.text },
  tick: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: colors.background },
  tickOnPhoto: { backgroundColor: ink.background },

  feed: { paddingHorizontal: spacing.md },
  post: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, marginBottom: spacing.xs },
  avatar: { borderRadius: radius.full },
  postActions: { flexDirection: 'row', gap: spacing.lg },
  postAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
