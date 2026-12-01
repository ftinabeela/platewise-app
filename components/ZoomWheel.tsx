// Zoom wheel above the shutter (PW/Camera Controls). At rest it shows only the value and a
// single centre line. Dragging left/right (1x to 5x) brings the ticks in; they fade out at the
// edges and disappear again shortly after the finger lifts. Screen readers step by 0.5x.
// 1x is the widest setting: expo-camera's zoom cannot go wider than the selected lens, so
// there is no 0.5x.

import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/src/theme';

const MIN = 1;
const MAX = 5;
const TICK_GAP = 15; // px between ticks; one tick = 0.1x
const PX_PER_X = TICK_GAP * 10;
const LAST_TICK = (MAX - MIN) * 10;

type Props = {
  value: number;
  onChange: (v: number) => void;
  width: number;
  disabled?: boolean;
  /** Colour behind the wheel, used for the faded edges. */
  fadeColor?: string;
};

export function ZoomWheel({ value, onChange, width, disabled, fadeColor = 'rgb(191, 216, 189)' }: Props) {
  const startValue = useRef(value);
  const latest = useRef(value);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [ticksOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    latest.current = value;
  }, [value]);
  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  // The refs are only read inside the gesture callbacks, never while rendering.
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 4,
      onPanResponderGrant: () => {
        startValue.current = latest.current;
        if (hideTimer.current) clearTimeout(hideTimer.current);
        Animated.timing(ticksOpacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();
      },
      onPanResponderMove: (_e, g) => {
        const next = Math.min(MAX, Math.max(MIN, startValue.current - g.dx / PX_PER_X));
        onChange(Math.round(next * 10) / 10);
      },
      onPanResponderRelease: () => {
        hideTimer.current = setTimeout(() => {
          Animated.timing(ticksOpacity, { toValue: 0, duration: 350, useNativeDriver: true }).start();
        }, 900);
      },
      onPanResponderTerminate: () => {
        Animated.timing(ticksOpacity, { toValue: 0, duration: 350, useNativeDriver: true }).start();
      },
    }),
  );

  // Ticks move with the value so the wheel looks like it turns; tick 0 is 1x, tick 40 is 5x.
  const offsetPx = (value - MIN) * PX_PER_X;
  const half = Math.ceil(width / 2 / TICK_GAP) + 1;
  const centreTick = Math.round(offsetPx / TICK_GAP);
  const ticks: { index: number; x: number }[] = [];
  for (let index = Math.max(0, centreTick - half); index <= Math.min(LAST_TICK, centreTick + half); index++) {
    ticks.push({ index, x: width / 2 + index * TICK_GAP - offsetPx });
  }

  const step = (d: number) => onChange(Math.min(MAX, Math.max(MIN, Math.round((value + d) * 2) / 2)));
  const fadeWidth = Math.round(width * 0.3);

  return (
    <View
      style={[styles.wrap, { width }, disabled && { opacity: 0.5 }]}
      pointerEvents={disabled ? 'none' : 'auto'}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Zoom"
      accessibilityHint="Drag left or right"
      accessibilityValue={{ text: `${value.toFixed(1)} times` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 0.5 : -0.5)}
    >
      <Text style={styles.value}>{value % 1 === 0 ? `${value}x` : `${value.toFixed(1)}x`}</Text>
      <View style={styles.track} {...pan.panHandlers}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: ticksOpacity }]} pointerEvents="none">
          {ticks.map(({ index, x }) => {
            const major = index % 10 === 0;
            return (
              <View
                key={index}
                style={[styles.tick, { left: x - 1, height: major ? 15 : 10, top: major ? 13 : 15, opacity: major ? 1 : 0.55 }]}
              />
            );
          })}
          <LinearGradient
            colors={[fadeColor, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.fade, { left: 0, width: fadeWidth }]}
          />
          <LinearGradient
            colors={['transparent', fadeColor]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.fade, { right: 0, width: fadeWidth }]}
          />
        </Animated.View>
        <View style={[styles.centre, { left: width / 2 - 1 }]} pointerEvents="none" />
      </View>
    </View>
  );
}

/** 1x to 5x → expo-camera zoom 0 to 1 (docs/figma-map.md, PW/Camera Controls). */
export const zoomToCamera = (v: number) => (v - MIN) / (MAX - MIN);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', alignSelf: 'center' },
  value: { fontFamily: fonts.semibold, fontSize: 20, color: colors.black },
  track: { height: 40, width: '100%', marginTop: 2 },
  tick: { position: 'absolute', width: 2, backgroundColor: colors.black, borderRadius: 1 },
  fade: { position: 'absolute', top: 0, bottom: 0 },
  centre: { position: 'absolute', top: 4, width: 2, height: 30, borderRadius: 1, backgroundColor: colors.black },
});
