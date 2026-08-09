import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkeletonImage } from './SkeletonImage';
import { ThemeColors } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useMenu } from '../contexts/MenuContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProfile } from '../hooks/useProfile';

type MenuItem = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
};

export function SideMenu() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { closeMenu } = useMenu();
  const { session, signOut } = useAuth();
  const { data: profile } = useProfile();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const email = session?.user.email ?? '';
  const displayName = profile?.display_name || email || 'Guest';
  const initial = (profile?.display_name || email || 'G').charAt(0).toUpperCase();

  const comingSoon = (feature: string) => {
    closeMenu();
    Alert.alert('Coming soon', `${feature} will be available in a future update.`);
  };

  const goToSignIn = () => {
    closeMenu();
    router.push('/sign-in');
  };

  const goToProfile = () => {
    closeMenu();
    if (!session) {
      router.push('/sign-in');
      return;
    }
    router.push('/profile');
  };

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          closeMenu();
          signOut();
        },
      },
    ]);
  };

  const groups: { title: string; items: MenuItem[] }[] = [
    {
      title: 'Account',
      items: [
        { icon: 'person-circle-outline', label: 'Profile', onPress: goToProfile },
        { icon: 'settings-outline', label: 'Settings', onPress: () => comingSoon('Settings') },
      ],
    },
    {
      title: 'General',
      items: [
        { icon: 'star-outline', label: 'Rate App', onPress: () => comingSoon('Rating VESTA') },
        {
          icon: 'chatbox-ellipses-outline',
          label: 'Share Feedback',
          onPress: () => comingSoon('Feedback'),
        },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: 'help-circle-outline', label: 'Help', onPress: () => comingSoon('Help center') },
        { icon: 'help-buoy-outline', label: 'Support', onPress: () => comingSoon('Support') },
      ],
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.logo}>VESTA</Text>

        <TouchableOpacity
          style={styles.userCard}
          activeOpacity={0.8}
          onPress={session ? goToProfile : goToSignIn}
        >
          {profile?.avatar_url ? (
            <SkeletonImage source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitial}>{initial}</Text>
            </View>
          )}
          <View style={styles.userInfo}>
            <Text style={styles.userName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.userMeta} numberOfLines={1}>
              {session ? email : 'Tap to sign in'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.groupCard}>
              {group.items.map((item, index) => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.menuRow, index < group.items.length - 1 && styles.menuRowDivider]}
                  activeOpacity={0.7}
                  onPress={item.onPress}
                >
                  <View style={styles.menuRowIcon}>
                    <Ionicons name={item.icon} size={18} color={colors.primary} />
                  </View>
                  <Text style={styles.menuRowLabel}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <TouchableOpacity
          style={styles.sessionRow}
          activeOpacity={0.7}
          onPress={session ? handleSignOut : goToSignIn}
        >
          <Ionicons
            name={session ? 'log-out-outline' : 'log-in-outline'}
            size={18}
            color={session ? '#C0392B' : colors.primary}
          />
          <Text style={[styles.sessionLabel, session && styles.sessionLabelDestructive]}>
            {session ? 'Sign Out' : 'Sign In'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
    logo: {
      fontFamily: 'Azonix',
      fontSize: 20,
      color: colors.primary,
      marginBottom: 20,
    },
    userCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      marginBottom: 28,
    },
    avatarImage: {
      width: 46,
      height: 46,
      borderRadius: 23,
    },
    avatarFallback: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      color: colors.white,
      fontSize: 18,
      fontWeight: '700',
    },
    userInfo: {
      flex: 1,
      gap: 2,
    },
    userName: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    userMeta: {
      fontSize: 12,
      color: colors.textMuted,
    },
    group: {
      marginBottom: 22,
    },
    groupTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 8,
      paddingHorizontal: 4,
    },
    groupCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    menuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 13,
      paddingHorizontal: 14,
    },
    menuRowDivider: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    menuRowIcon: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    menuRowLabel: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    sessionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
      paddingHorizontal: 14,
      marginTop: 4,
    },
    sessionLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.primary,
    },
    sessionLabelDestructive: {
      color: '#C0392B',
    },
  });
