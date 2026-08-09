import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { SkeletonImage } from './SkeletonImage';
import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { Post } from '../hooks/usePosts';
import { timeAgo } from '../lib/timeAgo';

// A single vertical feed card, used by app/(tabs)/explore.tsx. Auth-gating
// for the like action lives in the caller (onLikePress) — this component is
// purely presentational.
export function PostCard({
  post,
  onPress,
  onLikePress,
  onCommentPress,
}: {
  post: Post;
  onPress: () => void;
  onLikePress: () => void;
  onCommentPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        {post.authorAvatar ? (
          <SkeletonImage source={{ uri: post.authorAvatar }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarInitial}>{post.authorName.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.headerText}>
          <Text style={styles.authorName}>{post.authorName}</Text>
          <Text style={styles.time}>{timeAgo(post.createdAt)}</Text>
        </View>
      </View>

      <TouchableOpacity activeOpacity={0.95} onPress={onPress}>
        <SkeletonImage source={{ uri: post.imageUrl }} style={styles.image} resizeMode="cover" />
      </TouchableOpacity>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={onLikePress} activeOpacity={0.7}>
          <Ionicons
            name={post.likedByMe ? 'heart' : 'heart-outline'}
            size={22}
            color={post.likedByMe ? '#E0245E' : colors.text}
          />
          <Text style={styles.actionText}>{post.likeCount}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={onCommentPress} activeOpacity={0.7}>
          <Ionicons name="chatbubble-outline" size={20} color={colors.text} />
          <Text style={styles.actionText}>{post.commentCount}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
    },
    avatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
    },
    avatarFallback: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      color: colors.white,
      fontSize: 14,
      fontWeight: '700',
    },
    headerText: {
      gap: 1,
    },
    authorName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    time: {
      fontSize: 11,
      color: colors.textMuted,
    },
    image: {
      width: '100%',
      aspectRatio: 1,
      backgroundColor: colors.background,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 20,
      padding: 12,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    actionText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
    },
  });
