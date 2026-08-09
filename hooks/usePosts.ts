import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export type Post = {
  id: string;
  userId: string;
  imageUrl: string;
  createdAt: string;
  authorName: string;
  authorAvatar: string | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

type PostRow = {
  id: string;
  user_id: string;
  image_url: string;
  created_at: string;
  profiles: { display_name: string | null; avatar_url: string | null } | null;
  post_likes: { count: number }[];
  post_comments: { count: number }[];
};

function postsQueryKey(userId: string | undefined) {
  return ['posts', userId ?? 'guest'];
}

export function usePosts() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: postsQueryKey(userId),
    queryFn: async (): Promise<Post[]> => {
      const [postsResult, likesResult] = await Promise.all([
        supabase
          .from('posts')
          .select(
            // profiles!posts_user_id_fkey (not just `profiles(...)`) is required:
            // post_likes and post_comments *also* have a user_id -> profiles FK,
            // which gives PostgREST multiple possible posts<->profiles paths
            // (the direct one, plus implicit many-to-many ones through those
            // junction tables) — naming the FK explicitly resolves the
            // "ambiguous embedding" (PGRST201) this caused.
            'id, user_id, image_url, created_at, profiles!posts_user_id_fkey(display_name, avatar_url), post_likes(count), post_comments(count)'
          )
          .order('created_at', { ascending: false }),
        userId
          ? supabase.from('post_likes').select('post_id').eq('user_id', userId)
          : Promise.resolve({ data: [] as { post_id: string }[], error: null }),
      ]);

      // Errors are logged centrally, once per query after retries are
      // exhausted — see lib/queryClient.ts's QueryCache onError.
      if (postsResult.error) throw postsResult.error;
      if (likesResult.error) throw likesResult.error;

      const likedPostIds = new Set((likesResult.data ?? []).map((row) => row.post_id));
      const rows = (postsResult.data ?? []) as unknown as PostRow[];

      return rows.map((row) => ({
        id: row.id,
        userId: row.user_id,
        imageUrl: row.image_url,
        createdAt: row.created_at,
        authorName: row.profiles?.display_name?.trim() || 'VESTA member',
        authorAvatar: row.profiles?.avatar_url ?? null,
        likeCount: row.post_likes?.[0]?.count ?? 0,
        commentCount: row.post_comments?.[0]?.count ?? 0,
        likedByMe: likedPostIds.has(row.id),
      }));
    },
  });
}

function guessExtension(uri: string): string {
  const match = /\.(\w+)$/.exec(uri.split('?')[0]);
  return match ? match[1].toLowerCase() : 'jpg';
}

export function useCreatePost() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (imageUri: string) => {
      if (!userId) throw new Error('Not signed in');

      const extension = guessExtension(imageUri);
      const contentType = `image/${extension === 'jpg' ? 'jpeg' : extension}`;
      const path = `${userId}/${Date.now()}.${extension}`;

      const response = await fetch(imageUri);
      const arrayBuffer = await response.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('posts')
        .upload(path, arrayBuffer, { contentType });
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from('posts').getPublicUrl(path);

      const { error: insertError } = await supabase
        .from('posts')
        .insert({ user_id: userId, image_url: publicUrlData.publicUrl });
      if (insertError) throw insertError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
}

export function useTogglePostLike() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async ({ postId, liked }: { postId: string; liked: boolean }) => {
      if (!userId) throw new Error('Not signed in');
      if (liked) {
        const { error } = await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', userId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });
        if (error) throw error;
      }
    },
    onMutate: async ({ postId, liked }: { postId: string; liked: boolean }) => {
      const queryKey = postsQueryKey(userId);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<Post[]>(queryKey);
      queryClient.setQueryData<Post[]>(queryKey, (old) =>
        old?.map((post) =>
          post.id === postId
            ? { ...post, likedByMe: !liked, likeCount: post.likeCount + (liked ? -1 : 1) }
            : post
        )
      );
      return { previous, queryKey };
    },
    onError: (_err, _vars, context) => {
      if (context) queryClient.setQueryData(context.queryKey, context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
}
