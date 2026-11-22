import { Alert, Platform, ScrollView, StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { useStore } from '@/store';

export default function SettingsScreen() {
  const { resetSample, startEmpty } = useStore();

  // Both actions replace every Person and Conversation, so each asks first.
  const confirm = (title: string, action: string, onConfirm: () => void) => {
    // react-native-web has no Alert; the browser confirm stands in for the preview.
    if (Platform.OS === 'web') {
      if (window.confirm(title)) onConfirm();
      return;
    }
    Alert.alert(title, 'This clears every Person and Conversation.', [
      { text: 'Cancel', style: 'cancel' },
      { text: action, style: 'destructive', onPress: onConfirm },
    ]);
  };

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <Text accessibilityRole="header">Prototype</Text>
      <Button label="Reset sample people" onPress={() => confirm('Reset to the sample people?', 'Reset', resetSample)} />
      <Button label="Start empty" onPress={() => confirm('Start with no people?', 'Start empty', startEmpty)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
});
