// PROTOTYPE E · Edition: a morning paper about your people. The Next up Person is the
// lead story, headlined by what to remember. The rest are short pieces, then notes as pull quotes.
import { ArrowRight, Phone } from 'phosphor-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { dayDate, shortDate } from '@/domain/people';
import { colors, motion, radius, spacing, useColors } from '@/theme';

import { firstName, since, useFeed } from './feed';

/** First sentence as the headline, the rest as the dek. */
function split(text: string): [string, string] {
  const i = text.search(/[.!?](\s|$)/);
  return i < 0 ? [text, ''] : [text.slice(0, i + 1), text.slice(i + 1).trim()];
}

export function VariantE() {
  const f = useFeed();
  const c = useColors();
  const [lead, ...rest] = f.due;
  const [headline, dek] = lead ? split(lead.person.priorContext || `Catch up with ${firstName(lead.person.name)}.`) : ['', ''];

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <View style={styles.masthead}>
        <Text variant="footnote" style={styles.caps}>
          {dayDate(f.today)}
        </Text>
        <Text variant="footnote" style={styles.caps}>
          {f.due.length} due
        </Text>
      </View>

      {f.checking && (
        <Pressable onPress={() => f.check(f.checking!)} style={styles.correction}>
          <Text variant="footnote" style={styles.caps}>
            Unconfirmed
          </Text>
          <Text variant="headline">Did you talk to {firstName(f.checking.name)}?</Text>
        </Pressable>
      )}

      {lead && (
        <Animated.View entering={FadeIn.duration(motion.slow)} style={styles.lead}>
          <Text variant="footnote" style={styles.kicker}>
            Next up · {lead.person.label}
          </Text>
          <Pressable onPress={() => f.open(lead.person)} style={styles.leadBody}>
            <Text variant="largeTitle" style={styles.headline}>
              {headline}
            </Text>
            <View style={styles.byline}>
              {f.photos && <Photo source={lead.person.photo} size={40} style={styles.avatar} />}
              <View style={styles.grow}>
                <Text variant="headline">{lead.person.name}</Text>
                <Text variant="footnote">{since(lead, f.today)}</Text>
              </View>
            </View>
            {dek ? <Text style={styles.dek}>{dek}</Text> : null}
          </Pressable>
          <Pressable onPress={() => f.reach(lead.person)} style={styles.call}>
            <Phone size={22} weight="duotone" color={c.onAccent} />
            <Text variant="headline" style={{ color: c.onAccent }}>
              {lead.person.phone ? `Call ${firstName(lead.person.name)}` : 'Add number'}
            </Text>
          </Pressable>
        </Animated.View>
      )}

      {rest.length > 0 && (
        <View>
          <Text variant="footnote" style={[styles.caps, styles.rule]}>
            Also today
          </Text>
          {rest.map((s, i) => (
            <Animated.View key={s.person.id} entering={FadeIn.duration(motion.base).delay(200 + i * 60)}>
              <Pressable onPress={() => f.open(s.person)} style={styles.brief}>
                <View style={styles.grow}>
                  <Text variant="footnote" style={styles.caps}>
                    {s.person.label} · {s.daysOver}d over
                  </Text>
                  <Text variant="title" style={styles.briefName}>
                    {s.person.name}
                  </Text>
                  {s.person.priorContext ? (
                    <Text variant="subhead" numberOfLines={2}>
                      {s.person.priorContext}
                    </Text>
                  ) : null}
                </View>
                {f.photos && <Photo source={s.person.photo} size={72} style={styles.thumb} />}
                <Pressable onPress={() => f.reach(s.person)} hitSlop={12}>
                  <ArrowRight size={20} color={c.text} />
                </Pressable>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      )}

      {f.memories.length > 0 && (
        <View>
          <Text variant="footnote" style={[styles.caps, styles.rule]}>
            From your notes
          </Text>
          {f.memories.slice(0, 4).map((m) => (
            <Pressable key={m.conversation.id} onPress={() => f.open(m.person)} style={styles.quote}>
              <Text variant="largeTitle" style={styles.mark}>
                “
              </Text>
              <Text variant="callout" style={styles.quoteText}>
                {m.conversation.note}
              </Text>
              <Text variant="footnote">
                {m.person.name} · {shortDate(m.conversation.date)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xxl * 3, gap: spacing.lg },
  grow: { flex: 1 },
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },

  masthead: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderTopWidth: 3, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.text },
  correction: { gap: spacing.xs, padding: spacing.md, borderWidth: 1, borderColor: colors.quiet, borderStyle: 'dashed', borderRadius: radius.md },

  lead: { gap: spacing.md },
  kicker: { textTransform: 'uppercase', letterSpacing: 1.2, color: colors.text },
  leadBody: { gap: spacing.md },
  headline: { fontSize: 38, lineHeight: 44 },
  byline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { borderRadius: radius.full },
  dek: { fontSize: 19, lineHeight: 28 },
  call: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 56, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: colors.accent },

  rule: { paddingBottom: spacing.sm, borderBottomWidth: 3, borderColor: colors.text },
  brief: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  briefName: { fontSize: 22 },
  thumb: { borderRadius: radius.md },

  quote: { gap: spacing.xs, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.quiet },
  mark: { fontSize: 48, lineHeight: 48, height: 32 },
  quoteText: { fontSize: 18, lineHeight: 26 },
});
