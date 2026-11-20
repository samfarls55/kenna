import { Alert, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { useStore } from '@/store';

export default function SettingsScreen() {
  const { photoOnToday, setPhotoOnToday, resetSample, startEmpty } = useStore();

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
      <View style={styles.row}>
        <Text>Photo on Today</Text>
        <Switch value={photoOnToday} onValueChange={setPhotoOnToday} accessibilityLabel="Photo on Today" />
      </View>
      <Button label="Reset sample people" onPress={() => confirm('Reset to the sample people?', 'Reset', resetSample)} />
      <Button label="Start empty" onPress={() => confirm('Start with no people?', 'Start empty', startEmpty)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
