import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withDecay } from 'react-native-reanimated';

import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { HANGER_HEIGHT, HANGER_HOOK_CENTER_Y, Hanger } from './Hanger';

// Horizontal space reserved per hanger, and breathing room before the first
// and after the last one so nothing clips against the rail area's edges.
const HANGER_SLOT = 88;
// Distance between haptic ticks while dragging — deliberately much smaller
// than HANGER_SLOT so the vibration reads as a near-continuous texture
// through the whole swipe, not just a click as each hanger passes.
const HAPTIC_STEP = 14;
const EDGE_INSET = 24;
const RAIL_HEIGHT = 6;
const RAIL_TOP = 28;
// Where the hanger track starts (top) so each hanger's hook loop lines up
// with the rail's vertical center, regardless of RAIL_TOP/RAIL_HEIGHT above.
const TRACK_TOP = RAIL_TOP + RAIL_HEIGHT / 2 - HANGER_HOOK_CENTER_Y;
const BOTTOM_SPACE = 24;
const RAIL_AREA_HEIGHT = TRACK_TOP + HANGER_HEIGHT + BOTTOM_SPACE;
// How far a drag can stretch past the scrollable bounds before resisting hard.
const OVERSCROLL_LIMIT = 60;

function rubberBandClamp(value: number, min: number, max: number, limit: number) {
  'worklet';
  if (value > max) {
    const over = value - max;
    return max + limit * (1 - Math.exp(-over / limit));
  }
  if (value < min) {
    const over = min - value;
    return min - limit * (1 - Math.exp(-over / limit));
  }
  return value;
}

function tick() {
  Haptics.selectionAsync();
}

export function WardrobeRail({
  hangerCount = 10,
  style,
}: {
  hangerCount?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [containerWidth, setContainerWidth] = useState(0);

  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const lastTickSlot = useSharedValue(0);

  const trackWidth = hangerCount * HANGER_SLOT + EDGE_INSET * 2;
  const minTranslateX = Math.min(0, containerWidth - trackWidth);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  }, []);

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-10, 10])
    .onStart(() => {
      startX.value = translateX.value;
      lastTickSlot.value = Math.round(translateX.value / HAPTIC_STEP);
    })
    .onUpdate((e) => {
      const next = startX.value + e.translationX;
      translateX.value = rubberBandClamp(next, minTranslateX, 0, OVERSCROLL_LIMIT);
      // Tick every HAPTIC_STEP of movement — small enough that a continuous
      // swipe keeps firing ticks back-to-back, reading as one steady
      // vibration through the gesture rather than occasional clicks.
      const slot = Math.round(translateX.value / HAPTIC_STEP);
      if (slot !== lastTickSlot.value) {
        lastTickSlot.value = slot;
        runOnJS(tick)();
      }
    })
    .onEnd((e) => {
      translateX.value = withDecay({
        velocity: e.velocityX,
        clamp: [minTranslateX, 0],
        deceleration: 0.994,
        rubberBandEffect: true,
        rubberBandFactor: 0.7,
      });
    });

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={[styles.wrap, style]} onLayout={onLayout}>
      {/* Layer 1: fixed rail — never moves */}
      <View style={styles.railWrap} pointerEvents="none">
        <View style={styles.railShadow} />
        <View style={styles.railBar} />
      </View>

      {/* Layer 2: horizontally animated hanger track */}
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.track, { width: trackWidth }, trackStyle]}>
          {Array.from({ length: hangerCount }).map((_, i) => (
            <View key={i} style={styles.slot}>
              <Hanger />
            </View>
          ))}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      height: RAIL_AREA_HEIGHT,
      position: 'relative',
      overflow: 'hidden',
    },
    railWrap: {
      position: 'absolute',
      top: RAIL_TOP,
      left: 0,
      right: 0,
      height: 14,
      justifyContent: 'center',
    },
    railShadow: {
      position: 'absolute',
      top: 9,
      left: 4,
      right: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: '#000',
      opacity: 0.1,
    },
    railBar: {
      height: RAIL_HEIGHT,
      borderRadius: RAIL_HEIGHT / 2,
      backgroundColor: colors.primary,
    },
    track: {
      position: 'absolute',
      top: TRACK_TOP,
      left: 0,
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingHorizontal: EDGE_INSET,
    },
    slot: {
      width: HANGER_SLOT,
      alignItems: 'center',
    },
  });
