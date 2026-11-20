import { TextInput, type TextInputProps } from 'react-native';

import { colors, type, useColors } from '@/theme';

/** A TextInput in the brand's type and colors. Screens pass layout through style. */
export function TextField({ style, ...props }: TextInputProps) {
  // placeholderTextColor and selectionColor take plain strings.
  const c = useColors();
  return (
    <TextInput
      placeholderTextColor={c.secondaryText}
      selectionColor={c.accent}
      style={[type.body, { borderColor: colors.quiet }, style]}
      {...props}
    />
  );
}
