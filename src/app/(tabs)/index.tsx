import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { MoonStars, NotePencil, Phone, PhonePlus, UserPlus, type Icon } from 'phosphor-react-native';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { callName, daysBetween, lastConversation, queue, shortDate, upcoming, type Standing } from '@/domain/people';
import { useStore } from '@/store';
import { colors, motion, radius, spacing, useColors, useLargeText } from '@/theme';
import { useCall } from '@/use-call';

/** How far back "Recently talked" reaches. */
const RECENT_DAYS = 30;
/** Prior context lines shown before it trails off: more for Next up, the Person you're about to call. */
const LINES = { next: 5, rest: 3 };
const COMING_UP = 3;

const pressed = ({ pressed }: { pressed: boolean }) => pressed && styles.pressed;
/** Rows and circles glide to their new places when the queue changes (a Save, a Snooze). */
const settle = LinearTransition.duration(motion.base).easing(motion.settle);

/**
 * Call is a filled pill that gives a little under the finger; Snooze and Notes are plain.
 * Next up's Call is the screen's one accent element.
 */
function Action({ icon: Glyph, label, kind, ...props }: PressableProps & { icon: Icon; label: string; kind: 'main' | 'call' | 'plain' }) {
  const c = useColors();
  const ink = kind === 'main' ? c.onAccent : kind === 'call' ? c.text : c.secondaryText;
  const scale = useSharedValue(1);
  const squeeze = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const pill = kind !== 'plain';
  const to = (value: number) => {
    if (pill) scale.value = withTiming(value, { duration: motion.fast, easing: motion.settle });
  };
  return (
    <Animated.View style={squeeze}>
      <Pressable
        accessibilityRole="button"
        hitSlop={4}
        onPressIn={() => to(0.96)}
        onPressOut={() => to(1)}
        style={(s) => [styles.action, pill && styles.pill, kind === 'main' && styles.main, !pill && pressed(s)]}
        {...props}>
        <Glyph size={pill ? 20 : 18} weight={kind === 'main' ? 'duotone' : 'regular'} color={ink} />
        <Text variant={pill ? 'headline' : 'footnote'} style={{ color: ink }}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export default function TodayScreen() {
  const { people, conversations, today } = useStore();
  const call = useCall();
  const c = useColors();
  const big = useLargeText();

  const due = queue(people, conversations, today);
  const comingUp = upcoming(people, conversations, today)
    .filter((s) => !s.snoozed && s.daysOver < 0)
    .slice(0, COMING_UP);
  const recent = people
    .flatMap((person) => {
      const last = lastConversation(person, conversations);
      return last && daysBetween(last.date, today) <= RECENT_DAYS ? [{ person, last }] : [];
    })
    // Newest first; on the same day, the later-logged Conversation first.
    .sort((a, b) => b.last.date.localeCompare(a.last.date) || conversations.indexOf(b.last) - conversations.indexOf(a.last));
  const snoozedCount = people.filter((p) => p.snoozedUntil !== undefined && p.snoozedUntil > today).length;

  if (people.length === 0) {
    return (
      <Scroll contentContainerStyle={styles.content}>
        <View style={styles.empty}>
          <Text variant="title" accessibilityRole="header">
            Add people
          </Text>
          <Text variant="subhead">Add the people you want to keep up with, and Kenna will show who to call next.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/add-people')} style={(s) => [styles.addPeople, pressed(s)]}>
            <UserPlus size={24} weight="duotone" color={c.onAccent} />
            <Text variant="headline" style={styles.onAccent}>
              Add from Contacts
            </Text>
          </Pressable>
        </View>
      </Scroll>
    );
  }

  const entry = (s: Standing, i: number, upNext: boolean) => {
    const p = s.person;
    const next = upNext && i === 0;
    const name = callName(p.name);
    const first = p.name.split(' ')[0];
    const last = s.last ? `Last talked ${shortDate(s.last.date)}` : 'New';
    return (
      <Animated.View key={p.id} entering={FadeIn.duration(motion.base).delay(i * 50)} exiting={FadeOut.duration(motion.fast)} layout={settle}>
        <View style={[styles.entry, i === 0 && styles.first, !upNext && styles.faded]}>
          <Pressable
            testID={`today-person-${p.id}`}
            onPress={() => router.push(`/person/${p.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`${upNext ? `${i + 1}, ` : 'Coming up, '}${p.name}, ${last}`}
            accessibilityHint="Opens notes and history"
            style={(state) => [styles.who, big && styles.stacked, pressed(state)]}>
            {/* At accessibility text sizes the name drops below the number and photo and gets the full width. */}
            <View style={styles.badge}>
              {big ? (
                upNext && <Text variant="rank">{i + 1}</Text>
              ) : (
                <Text variant="rank" numberOfLines={1} adjustsFontSizeToFit style={styles.number}>
                  {upNext ? i + 1 : ''}
                </Text>
              )}
              <Photo name={p.name} source={p.photo} size={next ? 56 : 40} />
            </View>
            <View style={!big && styles.grow}>
              <Text variant={next ? 'title' : 'headline'} numberOfLines={2}>
                {p.name}
              </Text>
              <Text variant="footnote">{last}</Text>
            </View>
          </Pressable>
          <View style={[styles.indent, big && styles.flush]}>
            {p.priorContext ? (
              <Text variant="callout" numberOfLines={next ? LINES.next : LINES.rest}>
                {p.priorContext}
              </Text>
            ) : null}
            {upNext && (
              <View style={styles.actions}>
                {p.phone ? (
                  <Action
                    icon={Phone}
                    label={`Call ${first}`}
                    accessibilityLabel={`Call ${p.name}`}
                    kind={next ? 'main' : 'call'}
                    accessibilityHint="Touch and hold for FaceTime"
                    accessibilityActions={[{ name: 'longpress' }]}
                    onAccessibilityAction={(e) =>
                      e.nativeEvent.actionName === 'longpress' && router.push({ pathname: '/call/[id]', params: { id: p.id } })
                    }
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      void call(p);
                    }}
                    onLongPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      router.push({ pathname: '/call/[id]', params: { id: p.id } });
                    }}
                  />
                ) : (
                  <Action
                    icon={PhonePlus}
                    label="Add number"
                    kind={next ? 'main' : 'call'}
                    accessibilityLabel={`Add a number for ${name}`}
                    onPress={() => router.push({ pathname: '/number/[id]', params: { id: p.id } })}
                  />
                )}
                <Action
                  icon={MoonStars}
                  label="Snooze"
                  kind="plain"
                  accessibilityLabel={`Snooze ${name}`}
                  onPress={() => router.push(`/snooze/${p.id}`)}
                />
                <Action
                  icon={NotePencil}
                  label="Notes"
                  kind="plain"
                  accessibilityLabel={`Notes for ${name}`}
                  onPress={() => router.push(`/person/${p.id}`)}
                />
              </View>
            )}
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <Scroll testID="today-screen" contentContainerStyle={styles.content}>
      {recent.length > 0 && (
        <View style={styles.section}>
          <Text variant="footnote" accessibilityRole="header" style={styles.edge}>
            Recently talked
          </Text>
          <Scroll horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {recent.map(({ person, last }) => (
              <Animated.View key={person.id} entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.fast)} layout={settle}>
                <Pressable
                  onPress={() => router.push(`/conversation/${last.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${person.name}, talked ${shortDate(last.date)}`}
                  accessibilityHint="Opens the note from that Conversation"
                  style={(s) => [styles.recent, pressed(s)]}>
                  <View style={styles.ring}>
                    <Photo name={person.name} source={person.photo} size={60} />
                  </View>
                  <Text variant="footnote" numberOfLines={1} style={styles.recentName}>
                    {person.name.split(' ')[0]}
                  </Text>
                </Pressable>
              </Animated.View>
            ))}
          </Scroll>
        </View>
      )}

      <View style={styles.section}>
        {due.length > 0 ? (
          <Text variant="footnote" accessibilityRole="header" style={styles.edge}>
            Up next
          </Text>
        ) : (
          <View style={[styles.edge, styles.clear]}>
            <Text variant="title" accessibilityRole="header">
              All clear
            </Text>
            <Text variant="subhead">
              {snoozedCount > 0 ? `Nobody is due today · ${snoozedCount} snoozed` : 'Nobody is due today.'}
            </Text>
          </View>
        )}
        <View style={styles.edge}>
          {due.map((s, i) => entry(s, i, true))}
          {comingUp.map((s, i) => entry(s, due.length + i, false))}
        </View>
      </View>
    </Scroll>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;
/** Width of the queue number column; Prior context and actions line up after it. */
const NUMBER = 22;

const styles = StyleSheet.create({
  content: { paddingTop: spacing.md, paddingBottom: spacing.xxl, gap: spacing.lg },
  grow: { flex: 1 },
  edge: { paddingHorizontal: spacing.md },
  pressed: { opacity: 0.6 },
  section: { gap: spacing.sm },

  row: { paddingHorizontal: spacing.md, gap: spacing.md },
  // A minimum, not a fixed width: at large text sizes the first name widens its spot instead of truncating.
  recent: { minWidth: 68, alignItems: 'center', gap: spacing.xs },
  ring: { padding: 2, borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.quiet },
  recentName: { color: colors.text },

  entry: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  first: { borderTopWidth: 0, paddingTop: 0 },
  faded: { opacity: 0.55 },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  number: { width: NUMBER },
  indent: { gap: spacing.sm, paddingLeft: NUMBER + spacing.sm },
  flush: { paddingLeft: 0 },

  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  action: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  pill: { paddingHorizontal: spacing.md, borderRadius: radius.full, backgroundColor: colors.surface },
  main: { backgroundColor: colors.accent },
  onAccent: { color: colors.onAccent },

  clear: { gap: spacing.xs, paddingBottom: spacing.sm },
  empty: { gap: spacing.md, paddingHorizontal: spacing.md },
  addPeople: { ...card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 56, backgroundColor: colors.accent },
});
