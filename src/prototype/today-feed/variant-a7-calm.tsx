// PROTOTYPE A7 · Calm: A5 without the urgency math. No bars, no "18d late" counts.
// Order shows priority; the only time shown is when you last talked. Every Person has an
// image: their contact image, or the iOS default gray monogram, like Messages.
import { Image } from 'expo-image';
import { MoonStars, NotePencil, Phone, PhonePlus } from 'phosphor-react-native';
import { ActionSheetIOS, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Text } from '@/components/text';
import { shortDate, type Person, type Standing } from '@/domain/people';
import { colors, motion, palettes, radius, spacing, useColors } from '@/theme';

import { firstName, useFeed } from './feed';
import { CheckRow } from './variant-a5-blend';

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}

/** Photo when there is one, else initials on a gradient. Same footprint either way. */
export function Avatar({ person, size, photos }: { person: Person; size?: number; photos: boolean }) {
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
            <Stop offset="0" stopColor="#A5ABB8" />
            <Stop offset="1" stopColor="#858994" />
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

export type ActionMode = 'labels' | 'trailing' | 'buttons' | 'lead' | 'icons';

export function VariantA7({ actions = 'labels' }: { actions?: ActionMode }) {
  const f = useFeed();
  const c = useColors();

  // Snooze and Notes behind a long press, for the layouts that only show Call.
  const menu = (p: Person) => {
    if (Platform.OS !== 'ios') return f.snooze(p);
    ActionSheetIOS.showActionSheetWithOptions(
      { title: p.name, options: [p.phone ? 'Call' : 'Add number', 'Snooze', 'Notes', 'Cancel'], cancelButtonIndex: 3 },
      (i) => (i === 0 ? f.reach(p) : i === 1 ? f.snooze(p) : i === 2 ? f.open(p) : undefined),
    );
  };

  const callLabel = (p: Person) => (p.phone ? `Call ${firstName(p.name)}` : 'Add number');

  const post = (s: Standing, i: number, faded: boolean) => {
    const p = s.person;
    const lead = actions === 'lead' && i === 0;
    const trailingCall = !faded && (actions === 'trailing' || (actions === 'lead' && i > 0));
    return (
      <Animated.View key={p.id} entering={FadeIn.duration(motion.base).delay(200 + i * 50)} style={[styles.post, faded && styles.faded]}>
        <Pressable
          onPress={() => f.open(p)}
          onLongPress={faded ? undefined : () => menu(p)}
          style={styles.postHead}>
          <Text variant="title" style={styles.num}>
            {faded ? '' : i + 1}
          </Text>
          <Avatar person={p} size={40} photos={f.photos} />
          <View style={styles.grow}>
            <Text variant="headline">{p.name}</Text>
            <Text variant="footnote">{lastTalked(s)}</Text>
          </View>
          {trailingCall && (
            <Pressable onPress={() => f.reach(p)} style={styles.round} hitSlop={6} accessibilityLabel={callLabel(p)}>
              {p.phone ? <Phone size={22} color={c.text} /> : <PhonePlus size={22} color={c.text} />}
            </Pressable>
          )}
          {!faded && actions === 'icons' && (
            <View style={styles.iconPair}>
              <Pressable onPress={() => f.snooze(p)} hitSlop={8} accessibilityLabel={`Snooze ${p.name}`}>
                <MoonStars size={24} color={c.text} />
              </Pressable>
              <Pressable onPress={() => f.reach(p)} hitSlop={8} accessibilityLabel={callLabel(p)}>
                {p.phone ? <Phone size={24} color={c.text} /> : <PhonePlus size={24} color={c.text} />}
              </Pressable>
            </View>
          )}
        </Pressable>
        <View style={styles.indent}>
          {p.priorContext ? (
            <Text variant="callout" numberOfLines={3}>
              {p.priorContext}
            </Text>
          ) : null}
          {!faded && actions === 'labels' && (
            <View style={styles.actions}>
              <Pressable onPress={() => f.reach(p)} style={styles.action} hitSlop={8}>
                <Phone size={20} color={c.text} />
                <Text variant="footnote">{p.phone ? 'Call' : 'Add number'}</Text>
              </Pressable>
              <Pressable onPress={() => f.snooze(p)} style={styles.action} hitSlop={8}>
                <MoonStars size={20} color={c.text} />
                <Text variant="footnote">Snooze</Text>
              </Pressable>
              <Pressable onPress={() => f.open(p)} style={styles.action} hitSlop={8}>
                <NotePencil size={20} color={c.text} />
                <Text variant="footnote">Notes</Text>
              </Pressable>
            </View>
          )}
          {!faded && (actions === 'buttons' || lead) && (
            <View style={styles.buttons}>
              <Pressable onPress={() => f.reach(p)} style={[styles.callBtn, lead && styles.callLead]}>
                <Phone size={20} weight={lead ? 'duotone' : 'regular'} color={lead ? c.onAccent : c.text} />
                <Text variant="headline" style={lead ? { color: c.onAccent } : undefined}>
                  {callLabel(p)}
                </Text>
              </Pressable>
              <Pressable onPress={() => f.snooze(p)} style={styles.snoozeBtn} accessibilityLabel={`Snooze ${p.name}`}>
                <MoonStars size={20} color={c.text} />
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
              <Pressable onPress={() => f.open(s.person)} style={[styles.tile, i === 0 && styles.tileNext]}>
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
  initials: { fontFamily: Platform.select({ ios: 'System', default: undefined }), fontWeight: '600', color: '#FFFFFF' },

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
  round: { width: 44, height: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  iconPair: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingRight: spacing.xs },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  callBtn: { ...card, flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.surface },
  callLead: { minHeight: 56, backgroundColor: colors.accent },
  snoozeBtn: { ...card, width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
});
