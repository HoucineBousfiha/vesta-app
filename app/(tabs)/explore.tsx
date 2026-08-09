import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '../../components/PostCard';
import { ScreenHeader } from '../../components/ScreenHeader';
import { ThemeColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Post, usePosts, useTogglePostLike } from '../../hooks/usePosts';

export default function ExploreScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { data: posts, isLoading, isRefetching, refetch, error } = usePosts();
  const toggleLike = useTogglePostLike();

  const goToPost = (postId: string) => router.push(`/post/${postId}`);

  const handleLike = (post: Post) => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    toggleLike.mutate({ postId: post.id, liked: post.likedByMe });
  };

  const handleCreatePost = () => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    router.push('/create-post');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Explore" />

      <FlatList
        data={posts ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => goToPost(item.id)}
            onLikePress={() => handleLike(item)}
            onCommentPress={() => goToPost(item.id)}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, error && styles.emptyIconError]}>
                <Ionicons
                  name={error ? 'alert-circle-outline' : 'images-outline'}
                  size={30}
                  color={colors.white}
                />
              </View>
              <Text style={styles.emptyTitle}>{error ? "Couldn't load posts" : 'No posts yet'}</Text>
              <Text style={styles.emptySubtitle}>
                {error
                  ? error instanceof Error
                    ? error.message
                    : 'Something went wrong. Pull down to try again.'
                  : 'Be the first to share a look with the community.'}
              </Text>
            </View>
          ) : null
        }
      />

      <TouchableOpacity style={styles.fab} onPress={handleCreatePost} activeOpacity={0.85}>
        <Ionicons name="add" size={28} color={colors.white} />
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
      padding: 20,
      paddingBottom: 130,
      flexGrow: 1,
    },
    separator: {
      height: 16,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: 60,
      paddingHorizontal: 24,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.secondary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    emptyIconError: {
      backgroundColor: '#C0392B',
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 6,
    },
    emptySubtitle: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
    },
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 110,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: colors.primary,
      shadowOpacity: 0.4,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 5 },
      elevation: 10,
    },
  });
