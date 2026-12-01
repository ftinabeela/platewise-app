// Zoom wheel above the shutter (PW/Camera Controls): value under the centre tick,
// default 1x, drag left/right for 1x to 5x. Screen readers step by 0.5x.

import { useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/src/theme';

const MIN = 1;
const MAX = 5;
const TICK_GAP = 15; // px between ticks; one tick = 0.1x
const PX_PER_X = TICK_GAP * 10;

export function ZoomWheel({ value, onChange, width, disabled }: { value: number; onChange: (v: number) => void; width: number; disabled?: boolean }) {
  const startValue = useRef(value);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  // The refs are only read inside the gesture callbacks, never while rendering.
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 4,
      onPanResponderGrant: () => {
        startValue.current = latest.current;
      },
      onPanResponderMove: (_e, g) => {
        const next = Math.min(MAX, Math.max(MIN, startValue.current - g.dx / PX_PER_X));
        onChange(Math.round(next * 10) / 10);
      },
    }),
  );

  const count = Math.ceil(width / TICK_GAP) + 4;
  // Ticks scroll with the value so the wheel looks like it turns.
  const shift = ((value - MIN) * PX_PER_X) % TICK_GAP;
  const firstIndex = Math.floor(((value - MIN) * PX_PER_X) / TICK_GAP);

  const step = (d: number) => onChange(Math.min(MAX, Math.max(MIN, Math.round((value + d) * 2) / 2)));

  return (
    <View
      style={[styles.wrap, { width }, disabled && { opacity: 0.5 }]}
      pointerEvents={disabled ? 'none' : 'auto'}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Zoom"
      accessibilityValue={{ text: `${value.toFixed(1)} times` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 0.5 : -0.5)}
    >
      <Text style={styles.value}>{value % 1 === 0 ? `${value}x` : `${value.toFixed(1)}x`}</Text>
      <View style={styles.ticks} {...pan.panHandlers}>
        {Array.from({ length: count }).map((_, i) => {
          const offset = i - Math.floor(count / 2);
          const x = width / 2 + offset * TICK_GAP - shift;
          const index = firstIndex + offset;
          const major = index % 5 === 0;
          return <View key={i} style={[styles.tick, { left: x, height: major ? 15 : 12, opacity: major ? 1 : 0.6 }]} />;
        })}
        <View style={[styles.center, { left: width / 2 - 1 }]} />
      </View>
    </View>
  );
}

/** 1x to 5x → expo-camera zoom 0 to 1 (docs/figma-map.md, PW/Camera Controls). */
export const zoomToCamera = (v: number) => (v - MIN) / (MAX - MIN);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', alignSelf: 'center' },
  value: { fontFamily: fonts.semibold, fontSize: 20, color: colors.black },
  ticks: { height: 40, width: '100%', marginTop: 2 },
  tick: { position: 'absolute', top: 14, width: 2, backgroundColor: colors.black, borderRadius: 1 },
  center: { position: 'absolute', top: 0, width: 2, height: 30, backgroundColor: colors.black },
});
