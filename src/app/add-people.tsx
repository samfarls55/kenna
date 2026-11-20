import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { useStore } from '@/store';

/** Adding People from iPhone Contacts. The import isn't built yet, so the prototype offers sample People. */
export default function AddPeopleSheet() {
  const { resetSample } = useStore();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={styles.sheet}>
      <Text accessibilityRole="header">Contacts import is coming</Text>
      <Text>Picking People from your iPhone Contacts isn't built yet. Load sample people to try Kenna in the meantime.</Text>
      <Button
        label="Load sample people"
        onPress={() => {
          resetSample();
          close();
        }}
      />
      <Button label="Not now" onPress={close} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 16, gap: 12 },
});
