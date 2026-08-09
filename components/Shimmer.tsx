import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '../contexts/ThemeContext';

// A moving highlight sweeping across a solid base — the loading placeholder
// used by SkeletonImage, and reusable directly wherever a non-image
// placeholder needs the same treatment. Purely visual: has no idea what
// it's standing in for, or when to disappear (that's the caller's job).
export function Shimmer({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;

  const handleLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  useEffect(() => {
    if (width === 0) return;
    translateX.setValue(-width);
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: width,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [width, translateX]);

  return (
    <View
      style={[styles.base, { backgroundColor: colors.border }, style]}
      onLayout={handleLayout}
    >
      {width > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, { width, transform: [{ translateX }] }]}>
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.4)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
