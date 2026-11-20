import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { callName } from '@/domain/people';
import { useStore } from '@/store';

/** Type a phone number for a Person who has none. It's kept on the Person in Kenna. */
export default function NumberSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { people, setPhone } = useStore();
  const [number, setNumber] = useState('');

  const person = people.find((p) => p.id === id);
  if (!person) return null;
  // Keep only what a tel: link can dial.
  const phone = number.replace(/[^\d+]/g, '');

  return (
    <View style={styles.sheet}>
      <Text accessibilityRole="header">Number for {callName(person.name)}</Text>
      <TextField
        value={number}
        onChangeText={setNumber}
        autoFocus
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        placeholder="Phone number"
        style={styles.input}
        accessibilityLabel={`Phone number for ${callName(person.name)}`}
      />
      <Button
        label="Save"
        disabled={phone.replace('+', '').length < 3}
        onPress={() => {
          setPhone(person.id, phone);
          router.back();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 16, gap: 12 },
  input: { minHeight: 44, padding: 8, borderWidth: 1 },
});
