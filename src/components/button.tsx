import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/text';
import { colors } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

/** A plain outlined button with a 44pt target. VoiceOver reaches a long-press through the Actions rotor. */
export function Button({ label, onPress, onLongPress, disabled, accessibilityLabel, accessibilityHint }: Props) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityActions={onLongPress ? [{ name: 'longpress' }] : undefined}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'longpress' && onLongPress?.()}
      style={[styles.button, disabled && styles.disabled]}>
      <Text>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.quiet, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
});
