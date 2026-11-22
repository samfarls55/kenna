import { ScrollView, type ScrollViewProps } from 'react-native';

/**
 * The only scroll container. It scrolls only when its content overflows: iOS
 * otherwise lets a screen that fits drag and bounce. Vertical screens also inset
 * for the bars on their own.
 */
export function Scroll(props: ScrollViewProps) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior={props.horizontal ? undefined : 'automatic'}
      alwaysBounceVertical={false}
      alwaysBounceHorizontal={false}
      {...props}
    />
  );
}
