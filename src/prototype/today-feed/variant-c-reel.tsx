// PROTOTYPE C · Reel: one Person fills the screen. Swipe up for the next one due.
// Actions sit in a rail on the right, like a short-video feed.
import { Image } from 'expo-image';
import { ChatCircle, MoonStars, Phone } from 'phosphor-react-native';
import { useState, type ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { dueText, shortDate, type Standing } from '@/domain/people';
import { palettes, radius, spacing } from '@/theme';

import { firstName, since, useFeed } from './feed';

type Page = { kind: 'person'; s: Standing } | { kind: 'end' };

export function VariantC() {
  const f = useFeed();
  const insets = useSafeAreaInsets();
  const [h, setH] = useState(0);
  const [at, setAt] = useState(0);
  const pages: Page[] = [...f.due.map((s) => ({ kind: 'person' as const, s })), { kind: 'end' }];

  const render = ({ item, index }: { item: Page; index: number }) => {
    if (item.kind === 'end') {
      return (
        <View style={[styles.page, styles.end, { height: h, paddingTop: insets.top + spacing.xl }]}>
          <Text variant="title" style={{ color: ink.text }}>
            That's everyone due
          </Text>
          {f.later.slice(0, 5).map((s) => (
            <Pressable key={s.person.id} onPress={() => f.open(s.person)} style={styles.laterRow}>
              <Text variant="headline" style={{ color: ink.text, flex: 1 }}>
                {s.person.name}
              </Text>
              <Text variant="footnote" style={{ color: ink.secondaryText }}>
                {dueText(s.daysOver)}
              </Text>
            </Pressable>
          ))}
        </View>
      );
    }
    const { s } = item;
    const photo = f.photos && s.person.photo;
    return (
      <View style={[styles.page, { height: h }]}>
        {photo && <Image source={s.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
        <View style={[StyleSheet.absoluteFill, photo ? styles.scrim : styles.plain]} />

        <View style={[styles.counter, { top: insets.top + spacing.sm }]}>
          <Text variant="footnote" style={{ color: ink.text }}>
            {index + 1} of {f.due.length} due
          </Text>
        </View>

        <View style={[styles.bottom, { paddingBottom: insets.bottom + 110 }]}>
          <View style={styles.caption}>
            <Text variant="footnote" style={{ color: ink.secondaryText }}>
              {s.person.label} · {since(s, f.today)}
            </Text>
            <Text variant="largeTitle" style={styles.name}>
              {s.person.name}
            </Text>
            <Text variant="callout" style={{ color: ink.text, lineHeight: 22 }} numberOfLines={4}>
              {s.person.priorContext || 'Nothing to remember yet.'}
            </Text>
            {s.last?.note ? (
              <Text variant="footnote" style={{ color: ink.secondaryText }} numberOfLines={2}>
                {shortDate(s.last.date)} · {s.last.note}
              </Text>
            ) : null}
          </View>

          <View style={styles.rail}>
            <RailButton label={s.person.phone ? `Call` : 'Number'} main onPress={() => f.reach(s.person)}>
              <Phone size={28} weight="duotone" color={ink.onAccent} />
            </RailButton>
            <RailButton label="Snooze" onPress={() => f.snooze(s.person)}>
              <MoonStars size={26} color={ink.text} />
            </RailButton>
            <RailButton label={`${f.talks(s.person.id)}`} onPress={() => f.open(s.person)}>
              <ChatCircle size={26} color={ink.text} />
            </RailButton>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      {h > 0 && (
        <FlatList
          data={pages}
          keyExtractor={(p) => (p.kind === 'end' ? 'end' : p.s.person.id)}
          renderItem={render}
          pagingEnabled
          snapToInterval={h}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          getItemLayout={(_, i) => ({ length: h, offset: h * i, index: i })}
          onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.y / h))}
        />
      )}
      {f.checking && at === 0 && (
        <Pressable onPress={() => f.check(f.checking!)} style={[styles.checkPill, { top: insets.top + 40 }]}>
          <Text variant="headline" style={{ color: ink.background }}>
            Did you talk to {firstName(f.checking.name)}?
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function RailButton({ label, main, onPress, children }: { label: string; main?: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} style={styles.railItem} hitSlop={8}>
      <View style={[styles.railIcon, main && styles.railMain]}>{children}</View>
      <Text variant="footnote" style={{ color: ink.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

// The reel is always dark, like a photo viewer.
const ink = palettes.dark;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ink.background },
  page: { width: '100%', overflow: 'hidden', backgroundColor: ink.background },
  scrim: { backgroundColor: 'rgba(35,38,43,0.55)' },
  plain: { backgroundColor: ink.surface },
  counter: { position: 'absolute', left: spacing.md, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.full, backgroundColor: 'rgba(35,38,43,0.6)' },
  bottom: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: spacing.md, gap: spacing.md },
  caption: { flex: 1, gap: spacing.sm },
  name: { color: ink.text, fontSize: 48, lineHeight: 54 },
  rail: { gap: spacing.lg, alignItems: 'center' },
  railItem: { alignItems: 'center', gap: spacing.xs },
  railIcon: { width: 56, height: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(242,237,228,0.12)' },
  railMain: { width: 64, height: 64, backgroundColor: ink.accent },
  end: { paddingHorizontal: spacing.md, gap: spacing.md },
  laterRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: ink.quiet },
  checkPill: { position: 'absolute', alignSelf: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: ink.text },
});
