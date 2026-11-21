// PROTOTYPE B · Thread: each due Person is a post. Their Prior context is the post,
// past Conversations hang below it as a reply thread. Tabs swap the timeline.
import { CaretRight, ChatCircle, MoonStars, Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { dueText, shortDate, type Standing } from '@/domain/people';
import { colors, motion, radius, spacing, useColors } from '@/theme';

import { ago, firstName, useFeed } from './feed';

const TABS = ['Due', 'Coming up', 'Notes'] as const;
type Tab = (typeof TABS)[number];

export function VariantB() {
  const f = useFeed();
  const c = useColors();
  const [tab, setTab] = useState<Tab>('Due');

  const post = (s: Standing, i: number, lead: boolean) => {
    const thread = f.conversations
      .filter((x) => x.personId === s.person.id && x.note)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 2);
    return (
      <Animated.View key={s.person.id} entering={FadeIn.duration(motion.base).delay(i * 60)} style={styles.post}>
        <View style={styles.gutter}>
          {f.photos && s.person.photo ? <Photo source={s.person.photo} size={44} style={styles.avatar} /> : <View style={styles.dot} />}
          {thread.length > 0 && <View style={styles.line} />}
        </View>
        <View style={styles.body}>
          <Pressable onPress={() => f.open(s.person)} style={styles.head}>
            <Text variant="headline" numberOfLines={1} style={styles.shrink}>
              {s.person.name}
            </Text>
            <Text variant="footnote" numberOfLines={1} style={styles.grow}>
              {s.person.label}
            </Text>
            <Text variant="footnote">{dueText(s.daysOver)}</Text>
          </Pressable>
          <Text style={styles.text}>{s.person.priorContext || 'Nothing to remember yet.'}</Text>
          <View style={styles.actions}>
            <Pressable onPress={() => f.reach(s.person)} style={[styles.action, lead && styles.lead]} hitSlop={8}>
              <Phone size={18} weight={lead ? 'duotone' : 'regular'} color={lead ? c.onAccent : c.text} />
              <Text variant="footnote" style={lead ? { color: c.onAccent } : { color: c.text }}>
                {s.person.phone ? (lead ? `Call ${firstName(s.person.name)}` : 'Call') : 'Add number'}
              </Text>
            </Pressable>
            <Pressable onPress={() => f.snooze(s.person)} style={styles.action} hitSlop={8}>
              <MoonStars size={18} color={c.text} />
            </Pressable>
            <Pressable onPress={() => f.open(s.person)} style={styles.action} hitSlop={8}>
              <ChatCircle size={18} color={c.text} />
              <Text variant="footnote">{f.talks(s.person.id)}</Text>
            </Pressable>
          </View>
          {thread.map((t) => (
            <View key={t.id} style={styles.reply}>
              <Text variant="footnote">
                You · {shortDate(t.date)}
              </Text>
              <Text variant="subhead">{t.note}</Text>
            </View>
          ))}
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" stickyHeaderIndices={[0]} contentContainerStyle={styles.content}>
        <View style={styles.tabs}>
          {TABS.map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabOn]}>
              <Text variant="headline" style={tab === t ? undefined : { color: c.secondaryText }}>
                {t}
                {t === 'Due' && f.due.length ? ` ${f.due.length}` : ''}
              </Text>
            </Pressable>
          ))}
        </View>

        {f.checking && (
          <Pressable onPress={() => f.check(f.checking!)} style={styles.check}>
            <Text variant="headline" style={styles.grow}>
              Did you talk to {firstName(f.checking.name)}?
            </Text>
            <CaretRight size={16} color={c.quiet} />
          </Pressable>
        )}

        {tab === 'Due' && (f.due.length ? f.due.map((s, i) => post(s, i, i === 0)) : <Text style={styles.empty}>Nobody is due today.</Text>)}
        {tab === 'Coming up' && f.later.map((s, i) => post(s, i, false))}
        {tab === 'Notes' &&
          f.memories.map((m, i) => (
            <Animated.View key={m.conversation.id} entering={FadeIn.duration(motion.base).delay(i * 40)} style={styles.post}>
              <View style={styles.gutter}>
                {f.photos && m.person.photo ? <Photo source={m.person.photo} size={44} style={styles.avatar} /> : <View style={styles.dot} />}
              </View>
              <Pressable onPress={() => f.open(m.person)} style={styles.body}>
                <View style={styles.head}>
                  <Text variant="headline" style={styles.grow}>
                    {m.person.name}
                  </Text>
                  <Text variant="footnote">{ago(m.conversation.date, f.today)}</Text>
                </View>
                <Text style={styles.text}>{m.conversation.note}</Text>
              </Pressable>
            </Animated.View>
          ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: spacing.xxl * 3 },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  empty: { padding: spacing.md },

  tabs: { flexDirection: 'row', paddingHorizontal: spacing.md, gap: spacing.lg, backgroundColor: colors.background, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  tab: { paddingTop: spacing.md, paddingBottom: spacing.sm, borderBottomWidth: 3, borderColor: 'transparent' },
  tabOn: { borderColor: colors.text },

  check: { margin: spacing.md, marginBottom: 0, borderRadius: radius.lg, borderCurve: 'continuous', flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.surface },

  post: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  gutter: { width: 44, alignItems: 'center' },
  avatar: { borderRadius: radius.full },
  dot: { width: 10, height: 10, marginTop: 6, borderRadius: radius.full, backgroundColor: colors.quiet },
  line: { flex: 1, width: 2, marginTop: spacing.sm, backgroundColor: colors.surface },
  body: { flex: 1, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  text: { lineHeight: 24 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  action: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs },
  lead: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.accent },
  reply: { gap: 2, paddingLeft: spacing.sm, borderLeftWidth: 2, borderColor: colors.surface, marginBottom: spacing.sm },
});
