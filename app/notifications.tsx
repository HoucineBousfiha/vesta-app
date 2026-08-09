import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SkeletonImage } from '../components/SkeletonImage';
import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { NotificationItem, useMarkAllNotificationsRead, useNotifications } from '../hooks/useNotifications';
import { timeAgo } from '../lib/timeAgo';

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { data: notifications, isLoading } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const hasMarkedRead = useRef(false);

  useEffect(() => {
    // Mark everything as read once, the first time this screen is viewed —
    // not on every re-render (e.g. when Realtime pushes a new notification
    // in while this screen happens to be open).
    if (!hasMarkedRead.current) {
      hasMarkedRead.current = true;
      markAllRead.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goToPost = (postId: string) => router.push(`/post/${postId}`);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={styles.iconButton} />
      </View>

      <FlatList
        data={notifications ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => <NotificationRow item={item} onPress={() => goToPost(item.postId)} />}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="notifications-outline" size={30} color={colors.white} />
              </View>
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptySubtitle}>
                When someone likes or comments on your posts, it'll show up here.
              </Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

function NotificationRow({ item, onPress }: { item: NotificationItem; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const description = item.type === 'like' ? 'liked your post' : 'commented on your post';

  return (
    <TouchableOpacity
      style={[styles.row, !item.read && styles.rowUnread]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {item.actorAvatar ? (
        <SkeletonImage source={{ uri: item.actorAvatar }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarFallback}>
          <Text style={styles.avatarInitial}>{item.actorName.charAt(0).toUpperCase()}</Text>
        </View>
      )}

      <View style={styles.rowBody}>
        <Text style={styles.rowText}>
          <Text style={styles.rowActor}>{item.actorName}</Text> {description}
        </Text>
        <Text style={styles.rowTime}>{timeAgo(item.createdAt)}</Text>
      </View>

      {item.postImageUrl ? (
        <SkeletonImage source={{ uri: item.postImageUrl }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbFallback]}>
          <Ionicons name="image-outline" size={18} color={colors.textMuted} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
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
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 40,
      flexGrow: 1,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 16,
      marginBottom: 8,
    },
    rowUnread: {
      backgroundColor: colors.accentSoft,
    },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
    },
    avatarFallback: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      color: colors.white,
      fontSize: 16,
      fontWeight: '700',
    },
    rowBody: {
      flex: 1,
      gap: 2,
    },
    rowText: {
      fontSize: 14,
      color: colors.text,
      lineHeight: 19,
    },
    rowActor: {
      fontWeight: '700',
    },
    rowTime: {
      fontSize: 12,
      color: colors.textMuted,
    },
    thumb: {
      width: 44,
      height: 44,
      borderRadius: 10,
      backgroundColor: colors.card,
    },
    thumbFallback: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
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
  });
