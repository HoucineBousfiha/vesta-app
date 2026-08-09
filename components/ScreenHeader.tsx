import { Ionicons } from '@expo/vector-icons';
import { GlassView } from 'expo-glass-effect';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ThemeColors } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useMenu } from '../contexts/MenuContext';
import { useTheme } from '../contexts/ThemeContext';
import { useUnreadNotificationCount } from '../hooks/useNotifications';

const IS_IOS = Platform.OS === 'ios';

export function ScreenHeader({ title }: { title: string }) {
  const router = useRouter();
  const { session } = useAuth();
  const { openMenu } = useMenu();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const unreadCount = useUnreadNotificationCount();

  const handleNotificationsPress = () => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    router.push('/notifications');
  };

  return (
    <View style={styles.topBar}>
      <TouchableOpacity style={styles.menuButton} activeOpacity={0.8} onPress={openMenu}>
        {IS_IOS ? (
          <GlassView
            style={styles.glassFill}
            glassEffectStyle="regular"
            tintColor={colors.primary}
            isInteractive
          >
            <Image
              source={require('../assets/whitemenu-01.png')}
              style={styles.menuIcon}
              resizeMode="contain"
            />
          </GlassView>
        ) : (
          <Image
            source={require('../assets/whitemenu-01.png')}
            style={styles.menuIcon}
            resizeMode="contain"
          />
        )}
      </TouchableOpacity>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <TouchableOpacity style={styles.notifyButton} activeOpacity={0.8} onPress={handleNotificationsPress}>
        {IS_IOS ? (
          <GlassView style={styles.glassFill} glassEffectStyle="clear" isInteractive>
            <Ionicons name="notifications-outline" size={20} color={colors.primary} />
          </GlassView>
        ) : (
          <Ionicons name="notifications-outline" size={20} color={colors.primary} />
        )}
        {unreadCount > 0 && <View style={styles.notifyBadge} />}
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 14,
      backgroundColor: colors.background,
    },
    menuButton: Platform.select({
      ios: {
        width: 40,
        height: 40,
        borderRadius: 20,
      },
      default: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
      },
    }),
    notifyButton: Platform.select({
      ios: {
        width: 40,
        height: 40,
        borderRadius: 20,
      },
      default: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
      },
    }),
    glassFill: {
      flex: 1,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    notifyBadge: {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 9,
      height: 9,
      borderRadius: 4.5,
      backgroundColor: '#E0245E',
      borderWidth: 1.5,
      borderColor: colors.background,
    },
    menuIcon: {
      width: 18,
      height: 18,
    },
    title: {
      flex: 1,
      textAlign: 'center',
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
    },
  });
