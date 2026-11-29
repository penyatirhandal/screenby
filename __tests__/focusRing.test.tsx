import React from 'react';
import { StyleSheet, Text, type ViewStyle } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { Focusable, GamepadProvider } from '../src/gamepad/GamepadProvider';
import type { GamepadEvent } from '../src/gamepad/types';

jest.mock('../src/services/NexusGamepad', () => ({
  subscribeToGamepad: jest.fn((listener: (event: GamepadEvent) => void) => {
    (globalThis as Record<string, unknown>).__gamepadListener = listener;
    return () => {
      delete (globalThis as Record<string, unknown>).__gamepadListener;
    };
  }),
}));

function emitGamepad(event: GamepadEvent): void {
  const listener = (globalThis as Record<string, unknown>).__gamepadListener as
    | ((next: GamepadEvent) => void)
    | undefined;
  listener?.(event);
}

function Harness({
  focusedStyle,
}: {
  focusedStyle?: ViewStyle;
}): React.JSX.Element {
  return (
    <GamepadProvider handlers={{ onBack: () => undefined }}>
      <Focusable
        id="target"
        onPress={() => undefined}
        focusedStyle={focusedStyle}
      >
        <Text>Target</Text>
      </Focusable>
    </GamepadProvider>
  );
}

describe('gamepad focus ring modality', () => {
  it('stays hidden for touch users and appears only after gamepad input', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(<Harness />);
    });

    const ringCount = () =>
      renderer?.root.findAllByProps({ testID: 'target:focus-ring' }).length ??
      0;

    expect(ringCount()).toBe(0);

    ReactTestRenderer.act(() => {
      emitGamepad({
        type: 'key',
        keyCode: 96,
        action: 'down',
        repeat: false,
        source: 129,
        deviceName: 'Gamepad',
      });
    });

    expect(ringCount()).toBeGreaterThan(0);

    ReactTestRenderer.act(() => {
      const root = renderer?.root.findByProps({ testID: 'gamepad-root' });
      root?.props.onStartShouldSetResponderCapture?.({
        nativeEvent: { touches: [{}] },
        touchHistory: { numberActiveTouches: 1 },
      });
    });

    expect(ringCount()).toBe(0);

    ReactTestRenderer.act(() => {
      renderer?.unmount();
    });
  });

  it('resolves function styles into a plain style array for Animated', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <GamepadProvider handlers={{ onBack: () => undefined }}>
          <Focusable
            id="sized"
            style={({ pressed }) => [
              { width: 120, height: 80 },
              pressed && { opacity: 0.5 },
            ]}
          >
            <Text>Sized</Text>
          </Focusable>
        </GamepadProvider>,
      );
    });

    const node = renderer?.root.findByProps({ testID: 'sized' });
    const style = node?.props.style;
    const resolved =
      typeof style === 'function' ? style({ pressed: false }) : style;
    const flat = StyleSheet.flatten(resolved);

    expect(flat?.width).toBe(120);
    expect(flat?.height).toBe(80);
    expect(flat?.transform).toBeDefined();

    ReactTestRenderer.act(() => {
      renderer?.unmount();
    });
  });

  it('applies focusedStyle only while gamepad focus is visible', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <Harness focusedStyle={{ opacity: 0.42 }} />,
      );
    });

    const targetOpacity = () => {
      const target = renderer?.root.findByProps({ testID: 'target' });
      const style = target?.props.style;
      const resolved = typeof style === 'function' ? style({ pressed: false }) : style;
      return StyleSheet.flatten(resolved)?.opacity;
    };

    expect(targetOpacity()).toBeUndefined();

    ReactTestRenderer.act(() => {
      emitGamepad({
        type: 'key',
        keyCode: 96,
        action: 'down',
        repeat: false,
        source: 129,
        deviceName: 'Gamepad',
      });
    });

    expect(targetOpacity()).toBe(0.42);

    ReactTestRenderer.act(() => {
      const root = renderer?.root.findByProps({ testID: 'gamepad-root' });
      root?.props.onStartShouldSetResponderCapture?.({
        nativeEvent: { touches: [{}] },
        touchHistory: { numberActiveTouches: 1 },
      });
    });

    expect(targetOpacity()).toBeUndefined();

    ReactTestRenderer.act(() => {
      renderer?.unmount();
    });
  });
});
