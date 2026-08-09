import { ReactNode, useEffect, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedKeyboard,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

// How far down the sheet has to be dragged before it counts as "dismiss"
// rather than "let go, snap back open".
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 800;
// A plain timing curve (not a spring) for the open/close transitions —
// fast and predictable, with zero overshoot/bounce.
const OPEN_CLOSE_TIMING = { duration: 260, easing: Easing.out(Easing.cubic) };
// Only used when a released drag snaps back to open — a touch of spring
// physics there reads as responsive to the gesture, not "weird".
const SNAP_BACK_SPRING = { damping: 26, stiffness: 260 };

// A reusable bottom sheet: dims/reveals the screen behind it (this is
// meant to be the entire content of a route presented with
// presentation: 'transparentModal', see app/(auth)/_layout.tsx), slides
// up on mount, and can be dismissed by tapping the backdrop, dragging the
// handle down past CLOSE_DISTANCE/CLOSE_VELOCITY, or calling `close()`
// from inside (e.g. a button) via the render-prop children.
export function AuthSheet({
  onClose,
  children,
}: {
  onClose: () => void;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { height: screenHeight } = useWindowDimensions();
  // Tracks the keyboard directly via native show/hide events, not by
  // measuring this view's position relative to the app window — the latter
  // (what KeyboardAvoidingView does) reports the wrong offset for a screen
  // presented with presentation: 'transparentModal', which lives in a
  // separate native presentation context; that mismatch was pushing the
  // whole sheet off-screen the moment the keyboard opened.
  const keyboard = useAnimatedKeyboard();

  const translateY = useSharedValue(screenHeight);
  const backdropOpacity = useSharedValue(0);
  const startY = useSharedValue(0);

  useEffect(() => {
    translateY.value = withTiming(0, OPEN_CLOSE_TIMING);
    backdropOpacity.value = withTiming(1, OPEN_CLOSE_TIMING);
    // Mount-only: animate the sheet open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    backdropOpacity.value = withTiming(0, OPEN_CLOSE_TIMING);
    translateY.value = withTiming(screenHeight, OPEN_CLOSE_TIMING, (finished) => {
      if (finished) runOnJS(onClose)();
    });
  };

  const pan = Gesture.Pan()
    .onStart(() => {
      startY.value = translateY.value;
    })
    .onUpdate((e) => {
      translateY.value = Math.max(0, startY.value + e.translationY);
    })
    .onEnd((e) => {
      if (translateY.value > CLOSE_DISTANCE || e.velocityY > CLOSE_VELOCITY) {
        runOnJS(close)();
      } else {
        translateY.value = withSpring(0, SNAP_BACK_SPRING);
      }
    });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));
  const sheetStyle = useAnimatedStyle(() => {
    // Android's window already resizes for the keyboard on its own
    // (the default windowSoftInputMode), so only iOS needs an explicit
    // upward shift here — applying it on both would double-compensate.
    const keyboardOffset = Platform.OS === 'ios' ? keyboard.height.value : 0;
    // Lifting the sheet by the keyboard's height moves its *bottom* edge
    // clear of the keyboard, but the sheet's height was fixed (maxHeight
    // '92%' of the full screen) — on a form tall enough to fill most of
    // that, translating the whole fixed-height block up pushes its *top*
    // edge (the first field or two) off the top of the screen entirely.
    // Shrinking maxHeight by the same keyboardOffset keeps the top edge
    // on-screen; the ScrollView inside takes up the slack.
    return {
      transform: [{ translateY: translateY.value - keyboardOffset }],
      maxHeight: screenHeight - insets.top - 20 - keyboardOffset,
    };
  });

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
      </Animated.View>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }, sheetStyle]}>
          <GestureDetector gesture={pan}>
            <View style={styles.handleArea}>
              <View style={styles.handleBar} />
            </View>
          </GestureDetector>
          {typeof children === 'function' ? children(close) : children}
        </Animated.View>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
    },
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    sheetWrap: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    sheet: {
      // maxHeight is set dynamically in sheetStyle (it has to shrink as the
      // keyboard opens) — no static value here.
      backgroundColor: colors.background,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 12,
    },
    handleArea: {
      alignItems: 'center',
      paddingVertical: 12,
    },
    handleBar: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
    },
  });
