import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export type NotificationItem = {
  id: string;
  type: 'like' | 'comment';
  postId: string;
  postImageUrl: string | null;
  commentId: string | null;
  read: boolean;
  createdAt: string;
  actorName: string;
  actorAvatar: string | null;
};

type NotificationRow = {
  id: string;
  type: 'like' | 'comment';
  post_id: string;
  comment_id: string | null;
  read: boolean;
  created_at: string;
  actor: { display_name: string | null; avatar_url: string | null } | null;
  post: { image_url: string } | null;
};

export function notificationsQueryKey(userId: string | undefined) {
  return ['notifications', userId ?? 'guest'];
}

export function useNotifications() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: notificationsQueryKey(userId),
    queryFn: async (): Promise<NotificationItem[]> => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('notifications')
        .select(
          // Two FKs from notifications to profiles (user_id and actor_id) —
          // must name the actor one explicitly, same reason as posts/comments
          // embedding profiles elsewhere (see CLAUDE.md).
          'id, type, post_id, comment_id, read, created_at, actor:profiles!notifications_actor_id_fkey(display_name, avatar_url), post:posts!notifications_post_id_fkey(image_url)'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      // Errors are logged centrally, once per query after retries are
      // exhausted — see lib/queryClient.ts's QueryCache onError.
      if (error) throw error;

      const rows = (data ?? []) as unknown as NotificationRow[];
      return rows.map((row) => ({
        id: row.id,
        type: row.type,
        postId: row.post_id,
        postImageUrl: row.post?.image_url ?? null,
        commentId: row.comment_id,
        read: row.read,
        createdAt: row.created_at,
        actorName: row.actor?.display_name?.trim() || 'VESTA member',
        actorAvatar: row.actor?.avatar_url ?? null,
      }));
    },
    enabled: Boolean(userId),
  });
}

export function useUnreadNotificationCount(): number {
  const { data } = useNotifications();
  return data?.filter((item) => !item.read).length ?? 0;
}

export function useMarkAllNotificationsRead() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async () => {
      if (!userId) return;
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationsQueryKey(userId) });
    },
  });
}
