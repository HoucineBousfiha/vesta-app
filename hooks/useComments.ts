import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export type Comment = {
  id: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
  authorName: string;
  authorAvatar: string | null;
};

type CommentRow = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles: { display_name: string | null; avatar_url: string | null } | null;
};

export function useComments(postId: string) {
  return useQuery({
    queryKey: ['comments', postId],
    queryFn: async (): Promise<Comment[]> => {
      const { data, error } = await supabase
        .from('post_comments')
        .select(
          'id, post_id, user_id, content, created_at, profiles!post_comments_user_id_fkey(display_name, avatar_url)'
        )
        .eq('post_id', postId)
        .order('created_at', { ascending: true });
      if (error) throw error;

      const rows = (data ?? []) as unknown as CommentRow[];
      return rows.map((row) => ({
        id: row.id,
        postId: row.post_id,
        userId: row.user_id,
        content: row.content,
        createdAt: row.created_at,
        authorName: row.profiles?.display_name?.trim() || 'VESTA member',
        authorAvatar: row.profiles?.avatar_url ?? null,
      }));
    },
    enabled: Boolean(postId),
  });
}

export function useCreateComment(postId: string) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (content: string) => {
      if (!userId) throw new Error('Not signed in');
      const trimmed = content.trim();
      if (!trimmed) throw new Error('Comment cannot be empty');
      const { error } = await supabase
        .from('post_comments')
        .insert({ post_id: postId, user_id: userId, content: trimmed });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      // Comment counts are embedded in the feed query too.
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
}
