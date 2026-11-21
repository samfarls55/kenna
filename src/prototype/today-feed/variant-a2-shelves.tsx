// PROTOTYPE A2 · Shelves: story rows split by status (Overdue, Due today, Coming up),
// then the queue as a stack of story covers, in call order. Tap a cover to open its story.
import { Image } from 'expo-image';
import { CaretRight } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { dueText, type Standing } from '@/domain/people';
import { colors, motion, palettes, radius, spacing, useColors } from '@/theme';

import { firstName, late, since, useFeed } from './feed';
import { StoryViewer } from './variant-a-stories';

export function VariantA2() {
  const f = useFeed();
  const c = useColors();
  const [story, setStory] = useState<number | null>(null);
  const overdue = f.due.filter((s) => s.daysOver > 0);
  const today = f.due.filter((s) => s.daysOver === 0);

  const shelf = (title: string, list: Standing[], kind: 'over' | 'today' | 'later') =>
    list.length > 0 && (
      <View style={styles.shelf}>
        <View style={styles.shelfHead}>
          <View style={[styles.key, kind === 'over' ? styles.keyOver : kind === 'today' ? styles.keyToday : styles.keyLater]} />
          <Text variant="headline">
            {title} <Text variant="subhead">{list.length}</Text>
          </Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {list.map((s, i) => {
            const at = f.due.indexOf(s);
            const photo = !!(f.photos && s.person.photo);
            return (
              <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(i * 50)}>
                <Pressable
                  onPress={() => (at >= 0 ? setStory(at) : f.open(s.person))}
                  style={[styles.ring, kind === 'over' ? styles.keyOver : kind === 'today' ? styles.ringToday : styles.ringLater, at === 0 && styles.ringNext]}>
                  <View style={styles.circle}>
                    {photo ? (
                      <Image source={s.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : (
                      <Text variant="callout" numberOfLines={1} style={styles.circleName}>
                        {firstName(s.person.name)}
                      </Text>
                    )}
                  </View>
                </Pressable>
                <Text variant="footnote" numberOfLines={1} style={styles.under}>
                  {at === 0 ? 'Next up' : kind === 'later' ? late(s.daysOver) : firstName(s.person.name)}
                </Text>
                {kind === 'over' && (
                  <Text variant="footnote" style={[styles.under, { color: c.text }]}>
                    {s.daysOver}d late
                  </Text>
                )}
              </Animated.View>
            );
          })}
        </ScrollView>
      </View>
    );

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

        {shelf('Overdue', overdue, 'over')}
        {shelf('Due today', today, 'today')}
        {shelf('Coming up', f.later.slice(0, 6), 'later')}

        <View style={styles.covers}>
          {f.due.map((s, i) => {
            const photo = !!(f.photos && s.person.photo);
            return (
              <Animated.View key={s.person.id} entering={FadeIn.duration(motion.base).delay(250 + i * 60)}>
                <Pressable onPress={() => setStory(i)} style={[styles.cover, !photo && styles.coverPlain]}>
                  {photo && <Image source={s.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
                  {photo && <View style={[StyleSheet.absoluteFill, styles.scrim]} />}
                  <View style={styles.coverTop}>
                    <Text variant="footnote" style={photo ? styles.onPhoto : undefined}>
                      {i + 1} of {f.due.length}
                    </Text>
                    <View style={[styles.pill, s.daysOver > 0 ? styles.pillOver : styles.pillToday]}>
                      <Text variant="footnote" style={s.daysOver > 0 ? styles.pillOverText : { color: photo ? ink.text : c.text }}>
                        {dueText(s.daysOver)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.coverBody}>
                    <Text variant="title" style={photo ? styles.onPhoto : undefined}>
                      {s.person.name}
                    </Text>
                    <Text variant="callout" numberOfLines={3} style={photo ? styles.onPhoto : undefined}>
                      {s.person.priorContext || since(s, f.today)}
                    </Text>
                  </View>
                </Pressable>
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

  shelf: { gap: spacing.sm },
  shelfHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md },
  key: { width: 10, height: 10, borderRadius: 5 },
  keyOver: { backgroundColor: colors.text },
  keyToday: { borderWidth: 2, borderColor: colors.text },
  keyLater: { borderWidth: 1, borderColor: colors.quiet, borderStyle: 'dashed' },
  row: { paddingHorizontal: spacing.md, gap: spacing.md },
  ring: { width: 76, height: 76, borderRadius: 38, padding: 3, alignItems: 'center', justifyContent: 'center' },
  ringToday: { borderWidth: 2, borderColor: colors.text },
  ringLater: { borderWidth: 1.5, borderColor: colors.quiet, borderStyle: 'dashed', opacity: 0.7 },
  ringNext: { backgroundColor: colors.accent },
  circle: { width: 64, height: 64, borderRadius: 32, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.background },
  circleName: { fontSize: 13, paddingHorizontal: 4 },
  under: { textAlign: 'center', maxWidth: 76 },

  covers: { paddingHorizontal: spacing.md, gap: spacing.md },
  cover: { ...card, height: 220, overflow: 'hidden', padding: spacing.md, justifyContent: 'space-between' },
  coverPlain: { backgroundColor: colors.surface },
  scrim: { backgroundColor: 'rgba(35,38,43,0.5)' },
  coverTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  coverBody: { gap: spacing.xs },
  pill: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full },
  pillOver: { backgroundColor: colors.text },
  pillOverText: { color: colors.background },
  pillToday: { borderWidth: 1.5, borderColor: colors.text },
  onPhoto: { color: ink.text },
});
