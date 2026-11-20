import { router } from 'expo-router';
import { CaretRight, MoonStars, Notebook, Phone, PhonePlus, UserPlus, type Icon } from 'phosphor-react-native';
import { Pressable, ScrollView, StyleSheet, View, type PressableProps } from 'react-native';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { callName, daysBetween, dueText, shortDate, queue, upcoming, type Standing } from '@/domain/people';
import { useStore } from '@/store';
import { colors, radius, spacing, useColors } from '@/theme';
import { useCall } from '@/use-call';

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

function SideAction({ icon: Glyph, label, ...props }: PressableProps & { icon: Icon; label: string }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" style={(s) => [styles.side, pressed(s)]} {...props}>
      <Glyph size={20} color={c.text} />
      <Text variant="headline">{label}</Text>
    </Pressable>
  );
}

export default function TodayScreen() {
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
              <View style={styles.pill}>
                <Text variant="footnote">{next.person.label}</Text>
              </View>
            </View>
            {photoOnToday && <Photo source={next.person.photo} size={72} style={styles.photo} />}
          </View>

          <View
            accessible
            accessibilityLabel={`${sinceText}. Talk every ${next.person.rhythmDays} days. ${dueText(next.daysOver)}.`}
            style={styles.rhythm}>
            <Text variant="callout">{sinceText}</Text>
            {/* The track is the Rhythm; anything past it is how far overdue. */}
            <View style={styles.track}>
              <View style={[styles.onTime, { flex: next.person.rhythmDays }]} />
              {next.daysOver > 0 && <View style={[styles.over, { flex: next.daysOver }]} />}
            </View>
            <View style={styles.trackLabels}>
              <Text variant="footnote">Every {next.person.rhythmDays} days</Text>
              <Text variant="footnote">{dueText(next.daysOver)}</Text>
            </View>
          </View>

          {next.person.priorContext ? (
            <View style={styles.context}>
              <Text variant="footnote">Prior context</Text>
              <Text variant="callout" numberOfLines={4}>
                {next.person.priorContext}
              </Text>
            </View>
          ) : null}

          {next.person.phone ? (
            <MainAction
              icon={Phone}
              label={`Call ${callName(next.person.name)}`}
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
            <>
              <MainAction
                icon={PhonePlus}
                label="Add number"
                accessibilityLabel={`Add a number for ${callName(next.person.name)}`}
                onPress={() => router.push({ pathname: '/number/[id]', params: { id: next.person.id } })}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/check/[id]', params: { id: next.person.id, log: '1' } })}
                style={(s) => [styles.side, pressed(s)]}>
                <Text variant="headline">Log a Conversation</Text>
              </Pressable>
            </>
          )}

          <View style={styles.sides}>
            <SideAction
              icon={Notebook}
              label="Notes"
              accessibilityLabel={`Notes and history for ${next.person.name}`}
              accessibilityHint="Opens Prior context and Conversations"
              onPress={() => router.push(`/person/${next.person.id}`)}
            />
            <SideAction
              icon={MoonStars}
              label="Snooze"
              accessibilityLabel={`Snooze ${callName(next.person.name)}`}
              onPress={() => router.push(`/snooze/${next.person.id}`)}
            />
          </View>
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
  who: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginBottom: spacing.sm },
  photo: { borderRadius: radius.full },
  pill: { alignSelf: 'flex-start', marginTop: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full, backgroundColor: colors.surface },
  rhythm: { gap: spacing.sm },
  track: { flexDirection: 'row', gap: 3, height: 6 },
  onTime: { borderRadius: radius.full, backgroundColor: colors.quiet },
  over: { borderRadius: radius.full, backgroundColor: colors.text },
  trackLabels: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  context: { ...card, gap: spacing.xs, padding: spacing.md, backgroundColor: colors.surface },
  main: { ...card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 56, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.accent },
  onAccent: { color: colors.onAccent },
  sides: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  side: { ...card, flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.surface },

  clear: { gap: spacing.xs },

  listHead: { paddingBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
});
