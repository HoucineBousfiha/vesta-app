import { Ionicons } from '@expo/vector-icons';
import { GlassView } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Image,
  ImageBackground,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '../../constants/theme';

const IS_IOS = Platform.OS === 'ios';

const COMMUNITY_POSTS = [
  {
    id: '1',
    name: 'Yassine',
    time: '2h ago',
    likes: 128,
    comments: 12,
    avatar: 'https://i.pravatar.cc/80?img=13',
    photo:
      'https://images.unsplash.com/photo-1636590416708-68a4867918f1?w=400&q=80&auto=format&fit=crop&h=520',
  },
  {
    id: '2',
    name: 'Sara',
    time: '5h ago',
    likes: 92,
    comments: 8,
    avatar: 'https://i.pravatar.cc/80?img=47',
    photo:
      'https://images.unsplash.com/photo-1578102718171-ec1f91680562?w=400&q=80&auto=format&fit=crop&h=520',
  },
  {
    id: '3',
    name: 'Amine',
    time: '1d ago',
    likes: 75,
    comments: 6,
    avatar: 'https://i.pravatar.cc/80?img=33',
    photo:
      'https://images.unsplash.com/photo-1617114919297-3c8ddb01f599?w=400&q=80&auto=format&fit=crop&h=520',
  },
];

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

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTimeout(() => {
      setRefreshing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 1200);
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.menuButton} activeOpacity={0.8}>
          {IS_IOS ? (
            <GlassView
              style={styles.glassFill}
              glassEffectStyle="regular"
              tintColor={Colors.primary}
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
            tintColor={Colors.primary}
            colors={[Colors.primary]}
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
            <Text style={styles.greeting}>Hello, Houcine 👋</Text>
            <Text style={styles.headline}>
              Style it. Try it.{'\n'}
              <Text style={styles.headlineAccent}>Own your look.</Text>
            </Text>
            <Text style={styles.tagline}>Visualize any outfit on you{'\n'}with the power of AI.</Text>
          </View>
        </View>

        <View style={styles.ctaRow}>
          <TouchableOpacity style={styles.primaryCta} onPress={() => router.push('/try-on')}>
            <Ionicons name="camera-outline" size={20} color={Colors.white} />
            <View>
              <Text style={styles.primaryCtaTitle}>Try On</Text>
              <Text style={styles.primaryCtaSubtitle}>Start camera</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryCta} disabled>
            <Ionicons name="bag-outline" size={20} color={Colors.primary} />
            <View>
              <Text style={styles.secondaryCtaTitle}>Shop</Text>
              <Text style={styles.secondaryCtaSubtitle}>Coming soon</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>From the community</Text>
          <TouchableOpacity>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.communityRow}
        >
          {COMMUNITY_POSTS.map((post) => (
            <View key={post.id} style={styles.postCard}>
              <ImageBackground
                source={{ uri: post.photo }}
                style={styles.postPhoto}
                imageStyle={styles.postPhotoImage}
              >
                <LinearGradient
                  colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0)']}
                  style={styles.postTopScrim}
                />
                <LinearGradient
                  colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']}
                  style={styles.postBottomScrim}
                />
                <View style={styles.postOverlay}>
                  <View style={styles.postHeader}>
                    <Image source={{ uri: post.avatar }} style={styles.postAvatarImg} />
                    <View>
                      <Text style={styles.postName}>{post.name}</Text>
                      <Text style={styles.postTime}>{post.time}</Text>
                    </View>
                  </View>
                  <View style={styles.postStats}>
                    <Ionicons name="heart-outline" size={14} color={Colors.white} />
                    <Text style={styles.postStatText}>{post.likes}</Text>
                    <Ionicons
                      name="chatbubble-outline"
                      size={14}
                      color={Colors.white}
                      style={styles.postStatIcon}
                    />
                    <Text style={styles.postStatText}>{post.comments}</Text>
                  </View>
                </View>
              </ImageBackground>
            </View>
          ))}
        </ScrollView>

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
                <Image source={{ uri: store.logo }} style={styles.storeLogo} resizeMode="contain" />
              </View>
            </View>
          ))}
          <View style={styles.storeItem}>
            <View style={styles.storeBadge}>
              <Ionicons name="add" size={22} color={Colors.primary} />
            </View>
            <Text style={styles.storeMoreLabel}>More</Text>
          </View>
        </ScrollView>
      </ScrollView>

      <TouchableOpacity
        style={[styles.notifyButton, styles.notifyButtonOverlay, { top: insets.top + 8 }]}
        activeOpacity={0.8}
      >
        {IS_IOS ? (
          <GlassView style={styles.glassFill} glassEffectStyle="clear" isInteractive>
            <Ionicons name="notifications-outline" size={20} color={Colors.primary} />
          </GlassView>
        ) : (
          <Ionicons name="notifications-outline" size={20} color={Colors.primary} />
        )}
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
    backgroundColor: Colors.background,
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
      backgroundColor: Colors.primary,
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
      backgroundColor: Colors.background,
      borderWidth: 1,
      borderColor: Colors.border,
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
    color: Colors.primary,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textShadowColor: Colors.primary,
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
    color: Colors.textMuted,
    marginBottom: 6,
  },
  headline: {
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
    color: Colors.text,
    marginBottom: 10,
  },
  headlineAccent: {
    color: Colors.accent,
  },
  tagline: {
    fontSize: 13,
    color: Colors.textMuted,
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
    backgroundColor: Colors.primary,
    borderRadius: 18,
    paddingVertical: 20,
    paddingHorizontal: 14,
    minHeight: 74,
  },
  primaryCtaTitle: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '500',
  },
  primaryCtaSubtitle: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '300',
    opacity: 0.85,
  },
  secondaryCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.accentSoft,
    borderRadius: 18,
    paddingVertical: 20,
    paddingHorizontal: 14,
    minHeight: 74,
  },
  secondaryCtaTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '500',
  },
  secondaryCtaSubtitle: {
    color: Colors.textMuted,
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
    color: Colors.text,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.accent,
  },
  communityRow: {
    gap: 14,
    paddingBottom: 28,
  },
  postCard: {
    width: 140,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: Colors.card,
  },
  postPhoto: {
    width: 140,
    height: 230,
    justifyContent: 'space-between',
  },
  postPhotoImage: {
    borderRadius: 18,
  },
  postTopScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
  },
  postBottomScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 56,
  },
  postOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 10,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  postAvatarImg: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.white,
  },
  postName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  postTime: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  postStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postStatText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.white,
    marginLeft: 4,
  },
  postStatIcon: {
    marginLeft: 10,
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
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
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
    color: Colors.textMuted,
  },
});
