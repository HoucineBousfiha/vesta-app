import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { GlassView } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '../constants/theme';

const IS_IOS = Platform.OS === 'ios';

const TAB_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  explore: { label: 'Explore', icon: 'search-outline', activeIcon: 'search' },
  inbox: { label: 'Inbox', icon: 'chatbubble-outline', activeIcon: 'chatbubble' },
  profile: { label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
};

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const leftRoutes = state.routes.filter((route) => route.name !== 'try-on');
  const tryOnRoute = state.routes.find((route) => route.name === 'try-on');

  const focusedRouteName = state.routes[state.index]?.name;
  if (focusedRouteName === 'try-on') {
    return null;
  }

  const goTo = (routeName: string, routeKey: string, isFocused: boolean) => {
    const event = navigation.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true });
    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(routeName);
    }
  };

  const pillItems = leftRoutes.map((route) => {
    const routeIndex = state.routes.findIndex((r) => r.key === route.key);
    const isFocused = state.index === routeIndex;
    const meta = TAB_META[route.name];
    if (!meta) return null;

    return (
      <TouchableOpacity
        key={route.key}
        style={styles.pillItem}
        onPress={() => goTo(route.name, route.key, isFocused)}
      >
        <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
          <Ionicons
            name={isFocused ? meta.activeIcon : meta.icon}
            size={17}
            color={isFocused ? Colors.white : Colors.text}
          />
        </View>
        <Text style={styles.pillLabel}>{meta.label}</Text>
      </TouchableOpacity>
    );
  });

  return (
    <View style={[styles.wrapper, { paddingBottom: insets.bottom || 16 }]}>
      {IS_IOS ? (
        <GlassView style={styles.pillGlass} glassEffectStyle="regular">
          {pillItems}
        </GlassView>
      ) : (
        <View style={styles.pill}>{pillItems}</View>
      )}

      {tryOnRoute && (
        <TouchableOpacity
          style={styles.tryOnCircle}
          onPress={() =>
            goTo(
              tryOnRoute.name,
              tryOnRoute.key,
              state.index === state.routes.findIndex((r) => r.key === tryOnRoute.key)
            )
          }
        >
          {IS_IOS ? (
            <GlassView
              style={styles.tryOnFill}
              glassEffectStyle="regular"
              tintColor={Colors.primary}
              isInteractive
            >
              <Image
                source={require('../assets/try-on-icon-01.png')}
                style={styles.tryOnIcon}
                resizeMode="contain"
              />
            </GlassView>
          ) : (
            <LinearGradient
              colors={[Colors.primary, '#146b69']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.tryOnGradient}
            >
              <Image
                source={require('../assets/try-on-icon-01.png')}
                style={styles.tryOnIcon}
                resizeMode="contain"
              />
            </LinearGradient>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.background,
    borderRadius: 32,
    paddingVertical: 10,
    paddingHorizontal: 6,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  pillGlass: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: 32,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  pillItem: {
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 2,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: Colors.primary,
  },
  pillLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.text,
  },
  tryOnCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  tryOnFill: {
    flex: 1,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tryOnGradient: {
    flex: 1,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: Colors.primary,
    shadowOpacity: 0.5,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  tryOnIcon: {
    width: 30,
    height: 30,
  },
});
