import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkeletonImage } from '../../components/SkeletonImage';
import { ThemeColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useComments, useCreateComment } from '../../hooks/useComments';
import { usePosts, useTogglePostLike } from '../../hooks/usePosts';
import { timeAgo } from '../../lib/timeAgo';

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = id ?? '';
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { data: posts } = usePosts();
  const post = posts?.find((p) => p.id === postId);
  const toggleLike = useTogglePostLike();

  const { data: comments, isLoading: commentsLoading } = useComments(postId);
  const createComment = useCreateComment(postId);
  const [commentText, setCommentText] = useState('');

  const handleLike = () => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    if (!post) return;
    toggleLike.mutate({ postId: post.id, liked: post.likedByMe });
  };

  const handleFocusComment = () => {
    if (!session) router.push('/sign-in');
  };

  const handleSendComment = () => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    if (!commentText.trim()) return;
    createComment.mutate(commentText, { onSuccess: () => setCommentText('') });
  };

  if (!post) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.iconButton} onPress={() => router.back()} activeOpacity={0.8}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {post.authorName}
        </Text>
        <View style={styles.iconButton} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top}
      >
        <FlatList
          data={comments ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View>
              <SkeletonImage source={{ uri: post.imageUrl }} style={styles.postImage} resizeMode="cover" />
              <View style={styles.postMeta}>
                <View style={styles.authorRow}>
                  {post.authorAvatar ? (
                    <SkeletonImage source={{ uri: post.authorAvatar }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatarFallback}>
                      <Text style={styles.avatarInitial}>{post.authorName.charAt(0).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={styles.authorInfo}>
                    <Text style={styles.authorNameText}>{post.authorName}</Text>
                    <Text style={styles.postTime}>{timeAgo(post.createdAt)}</Text>
                  </View>
                </View>
                <View style={styles.statsRow}>
                  <TouchableOpacity style={styles.statButton} onPress={handleLike} activeOpacity={0.7}>
                    <Ionicons
                      name={post.likedByMe ? 'heart' : 'heart-outline'}
                      size={22}
                      color={post.likedByMe ? '#E0245E' : colors.textMuted}
                    />
                    <Text style={styles.statText}>{post.likeCount}</Text>
                  </TouchableOpacity>
                  <View style={styles.statButton}>
                    <Ionicons name="chatbubble-outline" size={20} color={colors.textMuted} />
                    <Text style={styles.statText}>{post.commentCount}</Text>
                  </View>
                </View>
                <Text style={styles.commentsHeading}>Comments</Text>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.commentRow}>
              {item.authorAvatar ? (
                <SkeletonImage source={{ uri: item.authorAvatar }} style={styles.commentAvatar} />
              ) : (
                <View style={styles.commentAvatarFallback}>
                  <Text style={styles.commentAvatarInitial}>{item.authorName.charAt(0).toUpperCase()}</Text>
                </View>
              )}
              <View style={styles.commentBubble}>
                <Text style={styles.commentAuthor}>{item.authorName}</Text>
                <Text style={styles.commentText}>{item.content}</Text>
                <Text style={styles.commentTime}>{timeAgo(item.createdAt)}</Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            !commentsLoading ? (
              <Text style={styles.emptyComments}>No comments yet — be the first to say something.</Text>
            ) : null
          }
        />

        <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
          <TextInput
            style={styles.composerInput}
            placeholder={session ? 'Add a comment…' : 'Sign in to comment'}
            placeholderTextColor={colors.textMuted}
            value={commentText}
            onChangeText={setCommentText}
            onFocus={handleFocusComment}
            multiline
          />
          <TouchableOpacity
            style={styles.sendButton}
            onPress={handleSendComment}
            disabled={createComment.isPending}
            activeOpacity={0.8}
          >
            {createComment.isPending ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="arrow-up" size={18} color={colors.white} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 14,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
    },
    headerTitle: {
      flex: 1,
      textAlign: 'center',
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
      marginHorizontal: 12,
    },
    loadingWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    listContent: {
      paddingBottom: 12,
    },
    postImage: {
      width: '100%',
      height: 420,
      backgroundColor: colors.card,
    },
    postMeta: {
      paddingHorizontal: 20,
      paddingTop: 14,
    },
    authorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
    },
    avatarFallback: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      color: colors.white,
      fontSize: 16,
      fontWeight: '700',
    },
    authorInfo: {
      gap: 1,
    },
    authorNameText: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    postTime: {
      fontSize: 12,
      color: colors.textMuted,
    },
    statsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 20,
      marginTop: 14,
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    statButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    statText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.textMuted,
    },
    commentsHeading: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginTop: 16,
      marginBottom: 4,
    },
    commentRow: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 20,
      paddingTop: 14,
      alignItems: 'flex-start',
    },
    commentAvatar: {
      width: 32,
      height: 32,
      borderRadius: 16,
    },
    commentAvatarFallback: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    commentAvatarInitial: {
      color: colors.white,
      fontSize: 13,
      fontWeight: '700',
    },
    commentBubble: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      gap: 2,
    },
    commentAuthor: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    commentText: {
      fontSize: 14,
      color: colors.text,
      lineHeight: 19,
    },
    commentTime: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
    },
    emptyComments: {
      textAlign: 'center',
      color: colors.textMuted,
      fontSize: 13,
      paddingHorizontal: 20,
      paddingTop: 24,
    },
    composer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
      paddingHorizontal: 20,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    composerInput: {
      flex: 1,
      maxHeight: 100,
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 16,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.text,
    },
    sendButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
  });
