import { Easing } from 'react-native-reanimated';

// Calm: things fade and settle. No flips, bounces, or overshoot.
export const motion = {
  fast: 150, // press and toggle feedback
  base: 250, // elements entering and leaving
  slow: 400, // sheets and large surfaces
  settle: Easing.bezier(0.25, 0.1, 0.25, 1),
} as const;
