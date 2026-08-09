import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export type TryOnHistoryItem = {
  id: string;
  storagePath: string;
  signedUrl: string;
  createdAt: string;
};

// Regenerated on every refetch — this just needs to survive one screen visit,
// not persist like the longer TTLs used elsewhere (e.g. body photos).
const SIGNED_URL_TTL_SECONDS = 60 * 60;

export function tryOnHistoryQueryKey(userId: string | undefined) {
  return ['try-on-history', userId ?? 'guest'];
}

export function useTryOnHistory() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: tryOnHistoryQueryKey(userId),
    queryFn: async (): Promise<TryOnHistoryItem[]> => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('try_on_results')
        .select('id, storage_path, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;

      const rows = data ?? [];
      if (rows.length === 0) return [];

      // One batched call for all paths rather than N individual
      // createSignedUrl() calls — this list can grow unbounded, unlike
      // body_photos' fixed 3 slots.
      const { data: signedUrls, error: signedError } = await supabase.storage
        .from('try-on-results')
        .createSignedUrls(
          rows.map((row) => row.storage_path),
          SIGNED_URL_TTL_SECONDS
        );
      if (signedError) throw signedError;

      const urlByPath = new Map((signedUrls ?? []).map((entry) => [entry.path, entry.signedUrl]));

      return rows.flatMap((row) => {
        const signedUrl = urlByPath.get(row.storage_path);
        if (!signedUrl) return [];
        return [{ id: row.id, storagePath: row.storage_path, signedUrl, createdAt: row.created_at }];
      });
    },
    enabled: Boolean(userId),
  });
}

export function useDeleteTryOnResult() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async ({ id, storagePath }: { id: string; storagePath: string }) => {
      if (!userId) throw new Error('Not signed in');
      const { error: removeError } = await supabase.storage.from('try-on-results').remove([storagePath]);
      if (removeError) throw removeError;
      const { error: deleteError } = await supabase
        .from('try_on_results')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);
      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tryOnHistoryQueryKey(userId) });
    },
  });
}
