// PROTOTYPE D · Week: your own timeline of keeping up. A week strip on top, then a
// day-by-day log: today's turn first, then who you talked to and what you heard.
import { Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { dayDate, daysBetween, shiftDay } from '@/domain/people';
import { colors, motion, radius, spacing, useColors } from '@/theme';

import { firstName, since, useFeed } from './feed';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function weekOf(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - start.getTime()) / 86_400_000 + 1) / 7);
}

export function VariantD() {
  const f = useFeed();
  const c = useColors();
  const [y, m, d] = f.today.split('-').map(Number);
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7; // Monday = 0
  const week = LETTERS.map((_, i) => shiftDay(f.today, i - dow));
  const [picked, setPicked] = useState<string | null>(null);

  const days = [...new Set(f.conversations.map((x) => x.date))]
    .filter((day) => day < f.today && (!picked || day === picked))
    .sort((a, b) => b.localeCompare(a));
  const talkedThisWeek = f.conversations.filter((x) => x.date >= week[0]).length;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <View style={styles.head}>
        <Text variant="largeTitle">Week {weekOf(f.today)}</Text>
        <Text variant="subhead">
          {talkedThisWeek} talked · {f.due.length} due
        </Text>
      </View>

      <View style={styles.strip}>
        {week.map((day, i) => {
          const talked = f.conversations.filter((x) => x.date === day);
          const isToday = day === f.today;
          const on = picked === day;
          return (
            <Pressable key={day} onPress={() => setPicked(on ? null : day)} style={[styles.day, isToday && styles.dayToday, on && styles.dayOn]}>
              <Text variant="footnote" style={isToday ? { color: c.background } : undefined}>
                {LETTERS[i]}
              </Text>
              <Text variant="headline" style={isToday ? { color: c.background } : day > f.today ? { color: c.secondaryText } : undefined}>
                {Number(day.slice(8))}
              </Text>
              <View style={styles.dots}>
                {talked.slice(0, 3).map((x) => (
                  <View key={x.id} style={[styles.dotMark, isToday && { backgroundColor: c.background }]} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>

      {!picked && (
        <View style={styles.section}>
          <Text variant="headline">Today</Text>
          {f.checking && (
            <Pressable onPress={() => f.check(f.checking!)} style={styles.entry}>
              <View style={[styles.pin, styles.pinOpen]} />
              <Text variant="headline" style={styles.grow}>
                Did you talk to {firstName(f.checking.name)}?
              </Text>
            </Pressable>
          )}
          {f.due.map((s, i) => (
            <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(i * 60)} style={styles.entry}>
              <View style={[styles.pin, i === 0 && styles.pinNext]} />
              <Pressable onPress={() => f.open(s.person)} style={styles.grow}>
                <Text variant="headline">Your turn with {s.person.name}</Text>
                <Text variant="subhead">{since(s, f.today)}</Text>
                {i === 0 && s.person.priorContext ? (
                  <Text variant="callout" style={styles.quote}>
                    {s.person.priorContext}
                  </Text>
                ) : null}
              </Pressable>
              <Pressable onPress={() => f.reach(s.person)} style={[styles.call, i === 0 && styles.callNext]} hitSlop={8}>
                <Phone size={20} weight={i === 0 ? 'duotone' : 'regular'} color={i === 0 ? c.onAccent : c.text} />
              </Pressable>
            </Animated.View>
          ))}
        </View>
      )}

      {days.map((day) => (
        <View key={day} style={styles.section}>
          <Text variant="headline">
            {dayDate(day)}
            <Text variant="footnote"> · {daysBetween(day, f.today)} days ago</Text>
          </Text>
          {f.conversations
            .filter((x) => x.date === day)
            .map((x) => {
              const p = f.people.find((q) => q.id === x.personId);
              if (!p) return null;
              return (
                <Pressable key={x.id} onPress={() => f.open(p)} style={styles.entry}>
                  <View style={styles.pin} />
                  <View style={styles.grow}>
                    <View style={styles.who}>
                      {f.photos && <Photo source={p.photo} size={24} style={styles.avatar} />}
                      <Text variant="body">
                        Talked with <Text variant="headline">{p.name}</Text>
                      </Text>
                    </View>
                    {x.note ? <Text variant="callout" style={styles.quote}>{x.note}</Text> : null}
                  </View>
                </Pressable>
              );
            })}
        </View>
      ))}
      {picked && days.length === 0 && <Text variant="subhead">No Conversations that day.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xxl * 3, gap: spacing.lg },
  grow: { flex: 1 },
  head: { gap: spacing.xs },

  strip: { flexDirection: 'row', gap: spacing.xs },
  day: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: spacing.sm, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.surface },
  dayToday: { backgroundColor: colors.text },
  dayOn: { borderWidth: 2, borderColor: colors.text },
  dots: { flexDirection: 'row', gap: 2, height: 6 },
  dotMark: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.text },

  section: { gap: spacing.sm },
  entry: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingLeft: spacing.xs },
  pin: { width: 10, height: 10, marginTop: 7, borderRadius: 5, borderWidth: 2, borderColor: colors.quiet },
  pinNext: { borderColor: colors.text, backgroundColor: colors.text },
  pinOpen: { borderStyle: 'dashed' },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { borderRadius: radius.full },
  quote: { marginTop: spacing.xs, padding: spacing.sm, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.surface, overflow: 'hidden' },
  call: { width: 44, height: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  callNext: { backgroundColor: colors.accent },
});
