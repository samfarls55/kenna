import { router, useLocalSearchParams } from 'expo-router';
import { CaretRight, ChatsCircle, MoonStars, Phone, PhonePlus, UserPlus, type Icon } from 'phosphor-react-native';
import { Pressable, ScrollView, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { Photo } from '@/components/photo';
import { PrototypeSwitcher } from '@/components/prototype-switcher';
import { Text } from '@/components/text';
import { callName, daysBetween, dueText, shortDate, queue, upcoming, type Standing } from '@/domain/people';
import { useStore } from '@/store';
import { colors, radius, spacing, useColors } from '@/theme';
import { useCall } from '@/use-call';
import { VariantA } from '@/prototype/today-feed/variant-a-stories';
import { VariantA1 } from '@/prototype/today-feed/variant-a1-badges';
import { VariantA2 } from '@/prototype/today-feed/variant-a2-shelves';
import { VariantA3 } from '@/prototype/today-feed/variant-a3-hero';
import { VariantA4 } from '@/prototype/today-feed/variant-a4-meters';
import { VariantA5 } from '@/prototype/today-feed/variant-a5-blend';
import { VariantA6 } from '@/prototype/today-feed/variant-a6-blend';
import { VariantA8 } from '@/prototype/today-feed/variant-a8-moments';
import { VariantA7 } from '@/prototype/today-feed/variant-a7-calm';
import { VariantB } from '@/prototype/today-feed/variant-b-thread';
import { VariantC } from '@/prototype/today-feed/variant-c-reel';
import { VariantD } from '@/prototype/today-feed/variant-d-week';
import { VariantE } from '@/prototype/today-feed/variant-e-edition';

// PROTOTYPE: five feed-style takes on Today, switchable via ?variant= and the floating bar.
// "now" is the current Today screen, kept for comparison.
const VARIANTS = [
  { key: 'A8', name: 'Recently talked + Up next', Screen: () => <VariantA8 row /> },
  { key: 'A9', name: 'Up next only, big #1', Screen: () => <VariantA8 row={false} /> },
  { key: 'A7a', name: 'Actions · Trailing call', Screen: () => <VariantA7 actions="trailing" /> },
  { key: 'A7b', name: 'Actions · Button row', Screen: () => <VariantA7 actions="buttons" /> },
  { key: 'A7c', name: 'Actions · Next up only', Screen: () => <VariantA7 actions="lead" /> },
  { key: 'A7d', name: 'Actions · Icon pair', Screen: () => <VariantA7 actions="icons" /> },
  { key: 'A7', name: 'Actions · Current (labels)', Screen: () => <VariantA7 /> },
  { key: 'A5', name: 'Badge tiles + numbered feed', Screen: VariantA5 },
  { key: 'A6', name: 'Meter tiles + numbered feed', Screen: VariantA6 },
  { key: 'A1', name: 'Stories · Badges', Screen: VariantA1 },
  { key: 'A2', name: 'Stories · Shelves', Screen: VariantA2 },
  { key: 'A3', name: 'Stories · Hero', Screen: VariantA3 },
  { key: 'A4', name: 'Stories · Meters', Screen: VariantA4 },
  { key: 'A', name: 'Stories (round 1)', Screen: VariantA },
  { key: 'B', name: 'Thread', Screen: VariantB },
  { key: 'C', name: 'Reel', Screen: VariantC },
  { key: 'D', name: 'Week', Screen: VariantD },
  { key: 'E', name: 'Edition', Screen: VariantE },
  { key: 'now', name: 'Current Today', Screen: CurrentToday },
];

export default function TodayScreen() {
  const { variant = 'A8' } = useLocalSearchParams<{ variant?: string }>();
  const { people } = useStore();
  const v = VARIANTS.find((x) => x.key === variant) ?? VARIANTS[0];
  // Empty and first-run states stay on the current screen.
  const Screen = people.length === 0 ? CurrentToday : v.Screen;
  return (
    <>
      <Screen />
      <PrototypeSwitcher variants={VARIANTS} current={v.key} />
    </>
  );
}

const pressed = ({ pressed }: { pressed: boolean }) => pressed && styles.pressed;

/** The screen's one accent element: Call, Add number, or Add from Contacts. */
function MainAction({ icon: Glyph, label, ...props }: PressableProps & { icon: Icon; label: string }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" style={(s) => [styles.main, pressed(s)]} {...props}>
      <Glyph size={24} weight="duotone" color={c.onAccent} />
      <Text variant="headline" style={styles.onAccent}>
        {label}
      </Text>
    </Pressable>
  );
}

function SideAction({ icon: Glyph, label, style, ...props }: Omit<PressableProps, 'style'> & { icon: Icon; label: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" style={(s) => [styles.side, pressed(s), style]} {...props}>
      <Glyph size={20} color={c.text} />
      <Text variant="headline">{label}</Text>
    </Pressable>
  );
}

function CurrentToday() {
  const { people, conversations, today, photoOnToday, openCheck } = useStore();
  const call = useCall();
  const c = useColors();

  const [next, ...rest] = queue(people, conversations, today);
  const waiting = next ? [] : upcoming(people, conversations, today).filter((s) => !s.snoozed);
  const comingUp = waiting.slice(0, 3);
  const checking = openCheck ? people.find((p) => p.id === openCheck) : undefined;
  const since = next ? daysBetween(next.last?.date ?? next.person.addedOn, today) : 0;
  const sinceText = !next
    ? ''
    : next.last
      ? `${since} ${since === 1 ? 'day' : 'days'} since you talked`
      : `Added ${shortDate(next.person.addedOn)} · no Conversations yet`;
  const snoozedCount = people.filter((p) => p.snoozedUntil !== undefined && p.snoozedUntil > today).length;

  const list = (title: string, standings: Standing[]) => (
    <View>
      <Text variant="headline" accessibilityRole="header" style={styles.listHead}>
        {title}
      </Text>
      {standings.map((s) => (
        <Pressable
          key={s.person.id}
          onPress={() => router.push(`/person/${s.person.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`${s.person.name}, ${s.person.label}, ${dueText(s.daysOver)}`}
          accessibilityHint="Opens notes and history"
          style={(p) => [styles.row, pressed(p)]}>
          <View style={styles.grow}>
            <Text>{s.person.name}</Text>
            <Text variant="subhead">
              {s.person.label} · {dueText(s.daysOver)}
            </Text>
          </View>
          <CaretRight size={16} color={c.quiet} />
        </Pressable>
      ))}
    </View>
  );

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      {checking && (
        <Pressable
          onPress={() => router.push(`/check/${checking.id}`)}
          accessibilityRole="button"
          accessibilityHint="Opens a sheet to answer"
          style={(s) => [styles.check, pressed(s)]}>
          <Text variant="headline" style={styles.grow}>
            Did you talk to {callName(checking.name)}?
          </Text>
          <CaretRight size={16} color={c.quiet} />
        </Pressable>
      )}

      {next ? (
        <View style={styles.next}>
          <View style={styles.who}>
            <View style={styles.grow}>
              <Text variant="footnote">
                {rest.length > 0 ? `Next up · 1 of ${rest.length + 1} due` : 'Next up'}
              </Text>
              <Text variant="largeTitle" accessibilityRole="header">
                {next.person.name}
              </Text>
              <View style={styles.meta}>
                <View style={styles.pill}>
                  <Text variant="footnote">{next.person.label}</Text>
                </View>
                <Text variant="callout">{sinceText}</Text>
              </View>
            </View>
            {photoOnToday && <Photo source={next.person.photo} size={72} style={styles.photo} />}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Prior context for ${next.person.name}: ${next.person.priorContext || 'nothing yet'}`}
            accessibilityHint="Opens notes and history"
            onPress={() => router.push(`/person/${next.person.id}`)}
            style={(s) => [styles.context, pressed(s)]}>
            <View style={styles.contextHead}>
              <Text variant="footnote" style={styles.grow}>
                Prior context
              </Text>
              <CaretRight size={16} color={c.quiet} />
            </View>
            {next.person.priorContext ? (
              <Text variant="callout" numberOfLines={4}>
                {next.person.priorContext}
              </Text>
            ) : (
              <Text variant="subhead">Nothing yet</Text>
            )}
          </Pressable>

          <View style={styles.actions}>
            <SideAction
              icon={MoonStars}
              label="Snooze"
              accessibilityLabel={`Snooze ${callName(next.person.name)}`}
              onPress={() => router.push(`/snooze/${next.person.id}`)}
              style={styles.snooze}
            />
            {next.person.phone ? (
              <MainAction
                icon={Phone}
                label={`Call ${next.person.name.split(' ')[0]}`}
                accessibilityHint="Touch and hold for FaceTime"
                accessibilityActions={[{ name: 'longpress' }]}
                onAccessibilityAction={(e) =>
                  e.nativeEvent.actionName === 'longpress' &&
                  router.push({ pathname: '/call/[id]', params: { id: next.person.id } })
                }
                onPress={() => call(next.person)}
                onLongPress={() => router.push({ pathname: '/call/[id]', params: { id: next.person.id } })}
              />
            ) : (
              <MainAction
                icon={PhonePlus}
                label="Add number"
                accessibilityLabel={`Add a number for ${callName(next.person.name)}`}
                onPress={() => router.push({ pathname: '/number/[id]', params: { id: next.person.id } })}
              />
            )}
          </View>

          {!next.person.phone && (
            <SideAction
              icon={ChatsCircle}
              label="Log a Conversation"
              onPress={() => router.push({ pathname: '/check/[id]', params: { id: next.person.id, log: '1' } })}
            />
          )}

        </View>
      ) : people.length === 0 ? (
        <View style={styles.next}>
          <Text variant="title" accessibilityRole="header">
            Add people
          </Text>
          <Text variant="subhead">Add the people you want to keep up with, and Kenna will show who to call next.</Text>
          <MainAction icon={UserPlus} label="Add from Contacts" onPress={() => router.push('/add-people')} />
        </View>
      ) : (
        <View style={styles.clear}>
          <Text variant="title" accessibilityRole="header">
            All clear
          </Text>
          <Text variant="subhead">
            {snoozedCount > 0 ? `Nobody is due today · ${snoozedCount} snoozed` : 'Nobody is due today.'}
          </Text>
        </View>
      )}

      {comingUp.length > 0 && (
        <View>
          {list('Coming up', comingUp)}
          {waiting.length > comingUp.length && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See all People"
              onPress={() => router.navigate('/people')}
              style={(s) => [styles.row, pressed(s)]}>
              <Text variant="headline" style={styles.grow}>
                See all
              </Text>
              <CaretRight size={16} color={c.quiet} />
            </Pressable>
          )}
        </View>
      )}

      {rest.length > 0 && list('Also due', rest)}
    </ScrollView>
  );
}

const card = { borderRadius: radius.lg, borderCurve: 'continuous' } as const;

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xxl, gap: spacing.xl },
  grow: { flex: 1 },
  pressed: { opacity: 0.6 },

  check: { ...card, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56, padding: spacing.md, backgroundColor: colors.surface },

  next: { gap: spacing.md },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  photo: { borderRadius: radius.full },
  pill: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.full, backgroundColor: colors.surface },
  context: { ...card, gap: spacing.xs, padding: spacing.md, backgroundColor: colors.surface },
  main: { ...card, flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 56, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.accent },
  onAccent: { color: colors.onAccent },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  snooze: { flexGrow: 0 },
  contextHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  side: { ...card, flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.surface },

  clear: { gap: spacing.xs },

  listHead: { paddingBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
});
