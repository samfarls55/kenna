// PROTOTYPE: floating variant switcher. Dev builds only; never ships.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function PrototypeSwitcher({ variants, current }: { variants: { key: string; name: string }[]; current: string }) {
  const insets = useSafeAreaInsets();
  const i = Math.max(0, variants.findIndex((v) => v.key === current));
  const go = (step: number) => router.setParams({ variant: variants[(i + step + variants.length) % variants.length].key });

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!__DEV__) return null;
  const v = variants[i];
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 64 }]}>
      <View style={styles.bar}>
        <Pressable onPress={() => go(-1)} hitSlop={10} style={styles.arrow}>
          <Text style={styles.text}>‹</Text>
        </Pressable>
        <Text style={styles.label}>
          {v.key} · {v.name}
        </Text>
        <Pressable onPress={() => go(1)} hitSlop={10} style={styles.arrow}>
          <Text style={styles.text}>›</Text>
        </Pressable>
      </View>
    </View>
  );
}

// Deliberately off-brand so it never reads as part of the design.
const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 999, backgroundColor: '#ff3b6b', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  arrow: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontSize: 26, fontWeight: '700', marginTop: -3 },
  label: { color: '#fff', fontSize: 14, fontWeight: '700', fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
});
