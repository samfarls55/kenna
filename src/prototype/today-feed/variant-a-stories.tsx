// PROTOTYPE A · Stories: due People as a story row; tap to flip through them full screen.
// Below, your past notes as a feed of memories.
import { Image } from 'expo-image';
import { CaretRight, MoonStars, NotePencil, Phone, X } from 'phosphor-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { shortDate, type Standing } from '@/domain/people';
import { colors, motion, palettes, radius, spacing, useColors } from '@/theme';

import { ago, firstName, since, useFeed } from './feed';

export function VariantA() {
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
          {f.due.map((s, i) => (
            <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(i * 60)}>
              <Pressable onPress={() => setStory(i)} style={styles.tileWrap}>
                <View style={[styles.tile, i === 0 && styles.tileNext]}>
                  {s.person.photo && f.photos ? (
                    <Image source={s.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <Text variant="title" style={styles.tileName} numberOfLines={2}>
                      {firstName(s.person.name)}
                    </Text>
                  )}
                </View>
                <Text variant="footnote" numberOfLines={1} style={styles.tileLabel}>
                  {i === 0 ? 'Next up' : `${s.daysOver}d over`}
                </Text>
              </Pressable>
            </Animated.View>
          ))}
          {f.later.slice(0, 4).map((s) => (
            <Pressable key={s.person.id} onPress={() => f.open(s.person)} style={[styles.tileWrap, styles.faded]}>
              <View style={[styles.tile, styles.tileLater]}>
                <Text variant="callout" style={styles.tileName} numberOfLines={2}>
                  {firstName(s.person.name)}
                </Text>
              </View>
              <Text variant="footnote" style={styles.tileLabel}>
                in {-s.daysOver}d
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.feed}>
          {f.memories.map((m, i) => (
            <Animated.View
              key={m.conversation.id}
              entering={FadeIn.duration(motion.base).delay(200 + i * 50)}
              style={styles.post}>
              <View style={styles.postHead}>
                {f.photos && <Photo source={m.person.photo} size={36} style={styles.avatar} />}
                <View style={styles.grow}>
                  <Text variant="headline">{m.person.name}</Text>
                  <Text variant="footnote">
                    {m.person.label} · {shortDate(m.conversation.date)}
                  </Text>
                </View>
                <Text variant="footnote">{ago(m.conversation.date, f.today)}</Text>
              </View>
              <Text variant="callout">{m.conversation.note}</Text>
              <View style={styles.postActions}>
                <Pressable onPress={() => f.reach(m.person)} style={styles.postAction} hitSlop={8}>
                  <Phone size={20} color={c.text} />
                  <Text variant="footnote">Call</Text>
                </Pressable>
                <Pressable onPress={() => f.open(m.person)} style={styles.postAction} hitSlop={8}>
                  <NotePencil size={20} color={c.text} />
                  <Text variant="footnote">{f.talks(m.person.id)} notes</Text>
                </Pressable>
              </View>
            </Animated.View>
          ))}
        </View>
      </ScrollView>

      <StoryViewer stories={f.due} index={story} onIndex={setStory} />
    </>
  );
}

export function StoryViewer({ stories, index, onIndex }: { stories: Standing[]; index: number | null; onIndex: (i: number | null) => void }) {
  const f = useFeed();
  const insets = useSafeAreaInsets();
  const s = index === null ? undefined : stories[index];
  const ink = palettes.dark;

  return (
    <Modal visible={!!s} animationType="fade" onRequestClose={() => onIndex(null)} statusBarTranslucent>
      {s && index !== null && (
        <View style={[styles.story, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md }]}>
          {s.person.photo && f.photos && (
            <Image source={s.person.photo} style={[StyleSheet.absoluteFill, styles.storyPhoto]} contentFit="cover" blurRadius={30} />
          )}
          <View style={styles.bars}>
            {stories.map((x, i) => (
              <View key={x.person.id} style={[styles.bar, i <= index && styles.barOn]} />
            ))}
          </View>
          <View style={styles.storyTop}>
            <Text variant="footnote" style={{ color: ink.text }}>
              {index + 1} of {stories.length} · {s.last ? `Last talked ${shortDate(s.last.date)}` : 'No Conversations yet'}
            </Text>
            <Pressable onPress={() => onIndex(null)} hitSlop={12}>
              <X size={24} color={ink.text} />
            </Pressable>
          </View>

          {/* Tap left or right half to move through the queue. */}
          <View style={styles.storyBody}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => onIndex(Math.max(0, index - 1))} />
            <Pressable
              style={[StyleSheet.absoluteFill, { left: '40%' }]}
              onPress={() => onIndex(index + 1 < stories.length ? index + 1 : null)}
            />
            <View pointerEvents="none" style={styles.storyText}>
              <Text variant="largeTitle" style={[styles.storyName, { color: ink.text }]}>
                {s.person.name}
              </Text>
              <Text variant="title" style={{ color: ink.text, fontSize: 24, lineHeight: 32 }}>
                {s.person.priorContext || 'Nothing to remember yet.'}
              </Text>
              {s.last?.note ? (
                <Text variant="callout" style={{ color: ink.secondaryText }}>
                  Last time, {shortDate(s.last.date)}: {s.last.note}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.storyActions}>
            <Pressable
              onPress={() => {
                onIndex(null);
                f.snooze(s.person);
              }}
              style={styles.storyGhost}>
              <MoonStars size={22} color={ink.text} />
            </Pressable>
            <Pressable
              onPress={() => {
                onIndex(null);
                f.reach(s.person);
              }}
              style={styles.storyCall}>
              <Phone size={22} weight="duotone" color={ink.onAccent} />
              <Text variant="headline" style={{ color: ink.onAccent }}>
                {s.person.phone ? `Call ${firstName(s.person.name)}` : 'Add number'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </Modal>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;
const ink = palettes.dark;

const styles = StyleSheet.create({
  content: { paddingTop: spacing.md, paddingBottom: spacing.xxl * 3, gap: spacing.lg },
  grow: { flex: 1 },
  check: { ...card, marginHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', minHeight: 56, padding: spacing.md, backgroundColor: colors.surface },

  row: { paddingHorizontal: spacing.md, gap: spacing.sm },
  tileWrap: { width: 92, gap: spacing.xs },
  faded: { opacity: 0.55 },
  tile: { ...card, width: 92, height: 128, overflow: 'hidden', justifyContent: 'flex-end', padding: spacing.sm, backgroundColor: colors.surface },
  tileNext: { borderWidth: 3, borderColor: colors.accent },
  tileLater: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.quiet, borderStyle: 'dashed' },
  tileName: { fontSize: 20 },
  tileLabel: { textAlign: 'center' },

  feed: { paddingHorizontal: spacing.md },
  post: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { borderRadius: radius.full },
  postActions: { flexDirection: 'row', gap: spacing.lg },
  postAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

  story: { flex: 1, backgroundColor: ink.background, paddingHorizontal: spacing.md, gap: spacing.sm },
  storyPhoto: { opacity: 0.35 },
  bars: { flexDirection: 'row', gap: spacing.xs },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(242,237,228,0.25)' },
  barOn: { backgroundColor: ink.text },
  storyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  storyBody: { flex: 1, justifyContent: 'center' },
  storyText: { gap: spacing.lg },
  storyName: { fontSize: 44, lineHeight: 50 },
  storyActions: { flexDirection: 'row', gap: spacing.sm },
  storyGhost: { ...card, width: 56, height: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: ink.surface },
  storyCall: { ...card, flex: 1, height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: ink.accent },
});
