import { Ionicons } from '@expo/vector-icons';
import { GlassView } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CommunityPostCard } from '../../components/CommunityPostCard';
import { SkeletonImage } from '../../components/SkeletonImage';
import { ThemeColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useMenu } from '../../contexts/MenuContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useUnreadNotificationCount } from '../../hooks/useNotifications';
import { usePosts } from '../../hooks/usePosts';
import { useProfile } from '../../hooks/useProfile';

const IS_IOS = Platform.OS === 'ios';
// usePosts() already returns newest-first; cap how many the home carousel
// pulls in so a busy feed doesn't render an enormous horizontal row here.
const HOME_COMMUNITY_LIMIT = 10;

const FEATURED_STORES = [
  {
    name: 'ZARA',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Zara_Logo.svg/250px-Zara_Logo.svg.png',
  },
  {
    name: 'Mango',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/Logo_of_Mango_%28new%29.svg/250px-Logo_of_Mango_%28new%29.svg.png',
  },
  {
    name: 'H&M',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/H%26M-Logo.svg/250px-H%26M-Logo.svg.png',
  },
  {
    name: 'Bershka',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Bershka_logo_2023.svg/250px-Bershka_logo_2023.svg.png',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const { session } = useAuth();
  const { data: profile } = useProfile();
  const { data: posts } = usePosts();
  const unreadCount = useUnreadNotificationCount();
  const { openMenu } = useMenu();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const useGlass = IS_IOS;

  const firstName = profile?.display_name?.trim().split(' ')[0];
  const greetingName = session ? firstName || session.user.email?.split('@')[0] || 'there' : 'Guest';

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTimeout(() => {
      setRefreshing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 1200);
  }, []);

  const handleTryOnPress = () => {
    // Signed-out users go straight to the sign-in sheet — no intermediate
    // "sign in to try things on" screen anymore.
    if (!session) {
      router.push('/sign-in');
      return;
    }
    router.push('/try-on');
  };

  const handleNotificationsPress = () => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    router.push('/notifications');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.menuButton} activeOpacity={0.8} onPress={openMenu}>
          {useGlass ? (
            <GlassView
              style={styles.glassFill}
              glassEffectStyle="regular"
              tintColor={colors.primary}
              isInteractive
            >
              <Image
                source={require('../../assets/whitemenu-01.png')}
                style={styles.menuIcon}
                resizeMode="contain"
              />
            </GlassView>
          ) : (
            <Image
              source={require('../../assets/whitemenu-01.png')}
              style={styles.menuIcon}
              resizeMode="contain"
            />
          )}
        </TouchableOpacity>
        <Text style={styles.logo}>VESTA</Text>
        <View style={styles.notifySpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.header}>
          <Image
            source={require('../../assets/hero-banner.png')}
            style={styles.heroArt}
            resizeMode="contain"
          />
          <View style={styles.headerText}>
            <Text style={styles.greeting}>Hello, {greetingName} 👋</Text>
            <Text style={styles.headline}>
              Style it. Try it.{'\n'}
              <Text style={styles.headlineAccent}>Own your look.</Text>
            </Text>
            <Text style={styles.tagline}>Visualize any outfit on you{'\n'}with the power of AI.</Text>
          </View>
        </View>

        <View style={styles.ctaRow}>
          <TouchableOpacity style={styles.primaryCta} onPress={handleTryOnPress}>
            <Ionicons name="camera-outline" size={20} color={colors.white} />
            <View>
              <Text style={styles.primaryCtaTitle}>Try On</Text>
              <Text style={styles.primaryCtaSubtitle}>Start camera</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryCta} disabled>
            <Ionicons name="bag-outline" size={20} color={colors.primary} />
            <View>
              <Text style={styles.secondaryCtaTitle}>Shop</Text>
              <Text style={styles.secondaryCtaSubtitle}>Coming soon</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>From the community</Text>
          <TouchableOpacity onPress={() => router.push('/explore')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        {posts && posts.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.communityRow}
          >
            {posts.slice(0, HOME_COMMUNITY_LIMIT).map((post) => (
              <CommunityPostCard
                key={post.id}
                post={post}
                onPress={() => router.push(`/post/${post.id}`)}
              />
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.communityEmpty}>No posts yet — be the first to share a look.</Text>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Featured stores (coming soon)</Text>
          <TouchableOpacity>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.storesRow}
        >
          {FEATURED_STORES.map((store) => (
            <View key={store.name} style={styles.storeItem}>
              <View style={styles.storeBadge}>
                <SkeletonImage source={{ uri: store.logo }} style={styles.storeLogo} resizeMode="contain" />
              </View>
            </View>
          ))}
          <View style={styles.storeItem}>
            <View style={styles.storeBadge}>
              <Ionicons name="add" size={22} color={colors.primary} />
            </View>
            <Text style={styles.storeMoreLabel}>More</Text>
          </View>
        </ScrollView>
      </ScrollView>

      <TouchableOpacity
        style={[styles.notifyButton, styles.notifyButtonOverlay, { top: insets.top + 8 }]}
        activeOpacity={0.8}
        onPress={handleNotificationsPress}
      >
        {useGlass ? (
          <GlassView style={styles.glassFill} glassEffectStyle="clear" isInteractive>
            <Ionicons name="notifications-outline" size={20} color={colors.primary} />
          </GlassView>
        ) : (
          <Ionicons name="notifications-outline" size={20} color={colors.primary} />
        )}
        {unreadCount > 0 && <View style={styles.notifyBadge} />}
      </TouchableOpacity>
    </SafeAreaView>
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
      paddingTop: 12,
      paddingBottom: 130,
    },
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
    menuIcon: {
      width: 18,
      height: 18,
    },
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
    notifySpacer: {
      width: 40,
      height: 40,
    },
    notifyButtonOverlay: {
      position: 'absolute',
      right: 20,
      zIndex: 999,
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
    glassFill: {
      flex: 1,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logo: {
      fontFamily: 'Azonix',
      fontWeight: '700',
      fontSize: 24,
      lineHeight: 24,
      letterSpacing: 2,
      color: colors.primary,
      includeFontPadding: false,
      textAlignVertical: 'center',
      textShadowColor: colors.primary,
      textShadowOffset: { width: 0.6, height: 0 },
      textShadowRadius: 0,
    },
    header: {
      position: 'relative',
      justifyContent: 'center',
      height: 184,
      marginBottom: 6,
    },
    headerText: {
      width: '60%',
    },
    greeting: {
      fontSize: 15,
      color: colors.textMuted,
      marginBottom: 6,
    },
    headline: {
      fontSize: 26,
      fontWeight: '700',
      lineHeight: 32,
      color: colors.text,
      marginBottom: 10,
    },
    headlineAccent: {
      color: colors.accent,
    },
    tagline: {
      fontSize: 13,
      color: colors.textMuted,
      lineHeight: 18,
    },
    heroArt: {
      position: 'absolute',
      top: -40,
      right: -65,
      width: 300,
      height: 220,
    },
    ctaRow: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 28,
    },
    primaryCta: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.primary,
      borderRadius: 18,
      paddingVertical: 20,
      paddingHorizontal: 14,
      minHeight: 74,
    },
    primaryCtaTitle: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '500',
    },
    primaryCtaSubtitle: {
      color: colors.white,
      fontSize: 12,
      fontWeight: '300',
      opacity: 0.85,
    },
    secondaryCta: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.accentSoft,
      borderRadius: 18,
      paddingVertical: 20,
      paddingHorizontal: 14,
      minHeight: 74,
    },
    secondaryCtaTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '500',
    },
    secondaryCtaSubtitle: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '300',
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    seeAll: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.accent,
    },
    communityRow: {
      gap: 14,
      paddingBottom: 28,
    },
    communityEmpty: {
      fontSize: 13,
      color: colors.textMuted,
      paddingBottom: 28,
    },
    storesRow: {
      flexDirection: 'row',
      gap: 14,
      paddingBottom: 8,
    },
    storeItem: {
      alignItems: 'center',
      gap: 6,
    },
    storeBadge: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    storeLogo: {
      width: 42,
      height: 42,
    },
    storeMoreLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.textMuted,
    },
  });
