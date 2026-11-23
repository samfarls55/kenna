import { setUpTests } from 'react-native-reanimated';

setUpTests();

// iOS calls a Modal's onDismiss once it has finished hiding; React Native's mock never does.
// The check dialog waits for it before opening the check sheet, so fire it when `visible` turns false.
jest.mock('react-native/Libraries/Modal/Modal', () => {
  const { useEffect, useRef } = require('react');
  const Actual = jest.requireActual('@react-native/jest-preset/jest/mocks/Modal').default;
  return {
    __esModule: true,
    default: function Modal(props: { visible?: boolean; onDismiss?: () => void }) {
      const wasVisible = useRef(props.visible);
      useEffect(() => {
        if (wasVisible.current && !props.visible) props.onDismiss?.();
        wasVisible.current = props.visible;
      });
      return <Actual {...props} />;
    },
  };
});
