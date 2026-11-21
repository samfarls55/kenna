// PROTOTYPE A7 · Calm: A5 without the urgency math. No bars, no "18d late" counts.
// Order shows priority; the only time shown is when you last talked. Every Person has an
// image: their photo, or initials on a soft gradient like Apple Contacts.
import { Image } from 'expo-image';
import { MoonStars, NotePencil, Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Text } from '@/components/text';
import { shortDate, type Person, type Standing } from '@/domain/people';
import { colors, fonts, motion, palettes, radius, spacing, useColors } from '@/theme';

import { firstName, useFeed } from './feed';
import { StoryViewer } from './variant-a-stories';
import { CheckRow } from './variant-a5-blend';

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}

/** Photo when there is one, else initials on a gradient. Same footprint either way. */
function Avatar({ person, size, photos }: { person: Person; size?: number; photos: boolean }) {
  const box = size ? { width: size, height: size, borderRadius: size / 2 } : StyleSheet.absoluteFill;
  if (photos && person.photo) {
    return <Image source={person.photo} style={[box, styles.clip]} contentFit="cover" accessibilityIgnoresInvertColors />;
  }
  const id = `g-${person.id}`;
  return (
    <View style={[box, styles.clip, styles.center]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palettes.light.secondaryText} stopOpacity={0.55} />
            <Stop offset="1" stopColor={palettes.light.secondaryText} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      <Text style={[styles.initials, { fontSize: size ? size * 0.4 : 44 }]}>{initials(person.name)}</Text>
    </View>
  );
}

function lastTalked(s: Standing): string {
  return s.last ? `Last talked ${shortDate(s.last.date)}` : 'New';
}

export function VariantA7() {
  const f = useFeed();
  const c = useColors();
  const [story, setStory] = useState<number | null>(null);

  const post = (s: Standing, i: number, faded: boolean) => {
    const note = f.notesFor(s.person.id, 1)[0];
    return (
      <Animated.View key={s.person.id} entering={FadeIn.duration(motion.base).delay(200 + i * 50)} style={[styles.post, faded && styles.faded]}>
        <Pressable onPress={() => (faded ? f.open(s.person) : setStory(i))} style={styles.postHead}>
          <Text variant="title" style={styles.num}>
            {faded ? '' : i + 1}
          </Text>
          <Avatar person={s.person} size={40} photos={f.photos} />
          <View style={styles.grow}>
            <Text variant="headline">{s.person.name}</Text>
            <Text variant="footnote">{lastTalked(s)}</Text>
          </View>
        </Pressable>
        <View style={styles.indent}>
          {s.person.priorContext ? <Text variant="callout">{s.person.priorContext}</Text> : null}
          {note ? (
            <Text variant="subhead">{note.id === s.last?.id ? note.note : `${shortDate(note.date)} · ${note.note}`}</Text>
          ) : null}
          {!faded && (
            <View style={styles.actions}>
              <Pressable onPress={() => f.reach(s.person)} style={styles.action} hitSlop={8}>
                <Phone size={20} color={c.text} />
                <Text variant="footnote">{s.person.phone ? 'Call' : 'Add number'}</Text>
              </Pressable>
              <Pressable onPress={() => f.snooze(s.person)} style={styles.action} hitSlop={8}>
                <MoonStars size={20} color={c.text} />
                <Text variant="footnote">Snooze</Text>
              </Pressable>
              <Pressable onPress={() => f.open(s.person)} style={styles.action} hitSlop={8}>
                <NotePencil size={20} color={c.text} />
                <Text variant="footnote">Notes</Text>
              </Pressable>
            </View>
          )}
        </View>
      </Animated.View>
    );
  };

  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <CheckRow />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {f.due.map((s, i) => (
            <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(i * 60)}>
              <Pressable onPress={() => setStory(i)} style={[styles.tile, i === 0 && styles.tileNext]}>
                <Avatar person={s.person} photos={f.photos} />
                <View style={[StyleSheet.absoluteFill, styles.scrim]} />
                <View style={styles.tileFoot}>
                  {i === 0 && (
                    <Text variant="footnote" style={styles.onPhoto}>
                      Next up
                    </Text>
                  )}
                  <Text variant="title" style={[styles.tileName, styles.onPhoto]} numberOfLines={2}>
                    {i === 0 ? s.person.name : firstName(s.person.name)}
                  </Text>
                </View>
              </Pressable>
            </Animated.View>
          ))}
        </ScrollView>

        <View style={styles.feed}>
          {f.due.map((s, i) => post(s, i, false))}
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
  faded: { opacity: 0.55 },
  clip: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: fonts.medium, color: palettes.light.background, letterSpacing: 1 },

  row: { paddingHorizontal: spacing.md, gap: spacing.sm },
  tile: { ...card, width: 104, height: 148, overflow: 'hidden', justifyContent: 'flex-end', padding: spacing.sm, backgroundColor: colors.surface },
  tileNext: { width: 200, borderWidth: 3, borderColor: colors.accent },
  scrim: { backgroundColor: 'rgba(35,38,43,0.3)' },
  tileFoot: { gap: 2 },
  tileName: { fontSize: 20, lineHeight: 24 },
  onPhoto: { color: ink.text },

  feed: { paddingHorizontal: spacing.md },
  post: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  num: { width: 22, fontSize: 22, color: colors.secondaryText },
  indent: { gap: spacing.sm, paddingLeft: 22 + spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.lg },
  action: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
