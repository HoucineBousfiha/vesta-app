import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Shimmer } from './Shimmer';
import { SkeletonImage } from './SkeletonImage';
import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { Post } from '../hooks/usePosts';
import { timeAgo } from '../lib/timeAgo';

// Home's "From the community" card — pulled out of index.tsx so the
// background photo can have its own per-card loading state. An
// ImageBackground can't use SkeletonImage directly (that wraps a plain
// <Image>, not something that hosts children on top the way ImageBackground
// does), so instead: the avatar/name/stats overlay only renders once the
// photo itself has loaded, and a Shimmer covers the whole card until then —
// revealing everything at once, rather than the avatar/text popping in over
// a still-blank photo.
export function CommunityPostCard({ post, onPress }: { post: Post; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <TouchableOpacity style={styles.postCard} activeOpacity={0.9} onPress={onPress}>
      <ImageBackground
        source={{ uri: post.imageUrl }}
        style={styles.postPhoto}
        imageStyle={styles.postPhotoImage}
        onLoad={() => setIsLoaded(true)}
      >
        {isLoaded && (
          <>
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
                {post.authorAvatar ? (
                  <SkeletonImage source={{ uri: post.authorAvatar }} style={styles.postAvatarImg} />
                ) : (
                  <View style={[styles.postAvatarImg, styles.postAvatarFallback]}>
                    <Text style={styles.postAvatarInitial}>
                      {post.authorName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View>
                  <Text style={styles.postName}>{post.authorName}</Text>
                  <Text style={styles.postTime}>{timeAgo(post.createdAt)}</Text>
                </View>
              </View>
              <View style={styles.postStats}>
                <Ionicons
                  name={post.likedByMe ? 'heart' : 'heart-outline'}
                  size={14}
                  color={colors.white}
                />
                <Text style={styles.postStatText}>{post.likeCount}</Text>
                <Ionicons
                  name="chatbubble-outline"
                  size={14}
                  color={colors.white}
                  style={styles.postStatIcon}
                />
                <Text style={styles.postStatText}>{post.commentCount}</Text>
              </View>
            </View>
          </>
        )}
      </ImageBackground>
      {!isLoaded && <Shimmer style={StyleSheet.absoluteFill} />}
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    postCard: {
      width: 140,
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: colors.card,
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
      borderColor: colors.white,
    },
    postAvatarFallback: {
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    postAvatarInitial: {
      color: colors.white,
      fontSize: 11,
      fontWeight: '700',
    },
    postName: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    postTime: {
      fontSize: 10,
      color: colors.textMuted,
    },
    postStats: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    postStatText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.white,
      marginLeft: 4,
    },
    postStatIcon: {
      marginLeft: 10,
    },
  });
