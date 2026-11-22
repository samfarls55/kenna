import { ScrollView, type ScrollViewProps } from 'react-native';

/**
 * The only scroll container. It scrolls only when its content overflows: iOS
 * otherwise lets a screen that fits drag and bounce. Vertical screens inset for the
 * notch and bars with 'always': 'automatic' skips them once bouncing is off and the
 * content fits.
 */
export function Scroll(props: ScrollViewProps) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior={props.horizontal ? undefined : 'always'}
      alwaysBounceVertical={false}
      alwaysBounceHorizontal={false}
      {...props}
    />
  );
}
