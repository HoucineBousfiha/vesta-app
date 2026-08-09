import { PropsWithChildren, useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, Pressable, StyleSheet, View } from 'react-native';

import { ThemeColors } from '../constants/theme';
import { useMenu } from '../contexts/MenuContext';
import { useTheme } from '../contexts/ThemeContext';
import { SideMenu } from './SideMenu';

const SCREEN_WIDTH = Dimensions.get('window').width;
const DRAWER_WIDTH = Math.round(SCREEN_WIDTH * 0.8);

export function AppDrawer({ children }: PropsWithChildren) {
  const { isMenuOpen, closeMenu } = useMenu();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: isMenuOpen ? 1 : 0,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isMenuOpen, progress]);

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, DRAWER_WIDTH] });
  const maskOpacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <View style={styles.root}>
      <View style={[styles.drawer, { width: DRAWER_WIDTH }]}>
        <SideMenu />
      </View>

      <Animated.View style={[styles.mainContent, { transform: [{ translateX }] }]}>
        {children}

        <Animated.View
          style={[StyleSheet.absoluteFill, styles.mask, { opacity: maskOpacity }]}
          pointerEvents={isMenuOpen ? 'auto' : 'none'}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={closeMenu} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    drawer: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
    },
    mainContent: {
      flex: 1,
      backgroundColor: colors.background,
      shadowColor: '#000',
      shadowOpacity: 0.25,
      shadowRadius: 16,
      shadowOffset: { width: 4, height: 0 },
      elevation: 20,
    },
    mask: {
      backgroundColor: 'rgba(0,0,0,0.45)',
    },
  });
