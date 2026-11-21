// PROTOTYPE A6 · Blend: A4's meter tiles, with A1's double-wide Next up, over the same
// numbered A4 feed as A5. Status reads as a bar everywhere instead of a badge.
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { motion, useColors } from '@/theme';

import { firstName, late, useFeed } from './feed';
import { StoryViewer } from './variant-a-stories';
import { measure, Meter } from './variant-a4-meters';
import { CheckRow, QueueFeed, styles } from './variant-a5-blend';

export function VariantA6() {
  const f = useFeed();
  const c = useColors();
  const [story, setStory] = useState<number | null>(null);

  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <CheckRow />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {f.due.map((s, i) => {
            const photo = !!(f.photos && s.person.photo);
            const { days } = measure(s, f.today);
            return (
              <Animated.View key={s.person.id} entering={FadeInDown.duration(motion.base).delay(i * 60)}>
                <Pressable onPress={() => setStory(i)} style={[styles.tile, local.tall, i === 0 && styles.tileNext]}>
                  {photo && <Image source={s.person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
                  {photo && <View style={[StyleSheet.absoluteFill, styles.scrim]} />}
                  <Text variant="footnote" style={photo ? styles.onPhoto : { color: c.text }}>
                    {i === 0 ? 'Next up' : late(s.daysOver)}
                  </Text>
                  <View style={styles.tileFoot}>
                    <Text variant="title" style={[styles.tileName, photo && styles.onPhoto]} numberOfLines={2}>
                      {i === 0 ? s.person.name : firstName(s.person.name)}
                    </Text>
                    <Meter s={s} today={f.today} onPhoto={photo} />
                    <Text variant="footnote" style={photo ? styles.onPhoto : undefined}>
                      {i === 0 ? `${late(s.daysOver)} · ` : ''}
                      {days} of {s.person.rhythmDays} days
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
        </ScrollView>
        <QueueFeed onStory={setStory} />
      </ScrollView>
      <StoryViewer stories={f.due} index={story} onIndex={setStory} />
    </>
  );
}

const local = StyleSheet.create({ tall: { width: 120, height: 168 } });
