import { Text as RNText, type TextProps } from 'react-native';

import { type } from '@/theme';

/** The only text component. Variants are the type ramp in src/theme/typography.ts. */
export function Text({ variant = 'body', style, ...props }: TextProps & { variant?: keyof typeof type }) {
  return <RNText style={[type[variant], style]} {...props} />;
}
