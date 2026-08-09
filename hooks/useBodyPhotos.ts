import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export type BodyPhotoSlot = 'front' | 'side' | 'back';

export type BodyPhoto = {
  slot: BodyPhotoSlot;
  storagePath: string;
  signedUrl: string;
  updatedAt: string;
};

export type BodyPhotosBySlot = Record<BodyPhotoSlot, BodyPhoto | null>;

// The body-photos bucket is private, so reads go through a signed URL rather
// than a public one. A week is generous relative to how often this screen is
// actually opened, and a fresh signed URL is issued on every refetch anyway.
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;

function bodyPhotosQueryKey(userId: string | undefined) {
  return ['body-photos', userId ?? 'guest'];
}

export function useBodyPhotos() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: bodyPhotosQueryKey(userId),
    queryFn: async (): Promise<BodyPhotosBySlot> => {
      const empty: BodyPhotosBySlot = { front: null, side: null, back: null };
      if (!userId) return empty;

      const { data, error } = await supabase
        .from('body_photos')
        .select('slot, storage_path, updated_at')
        .eq('user_id', userId);
      // Errors are logged centrally, once per query after retries are
      // exhausted — see lib/queryClient.ts's QueryCache onError.
      if (error) throw error;

      const result: BodyPhotosBySlot = { ...empty };
      for (const row of data ?? []) {
        const { data: signedData, error: signedError } = await supabase.storage
          .from('body-photos')
          .createSignedUrl(row.storage_path, SIGNED_URL_TTL_SECONDS);
        if (signedError) {
          console.error('[useBodyPhotos] signed URL failed:', signedError);
          continue;
        }
        result[row.slot as BodyPhotoSlot] = {
          slot: row.slot as BodyPhotoSlot,
          storagePath: row.storage_path,
          signedUrl: signedData.signedUrl,
          updatedAt: row.updated_at,
        };
      }
      return result;
    },
    enabled: Boolean(userId),
  });
}

function guessExtension(uri: string): string {
  const match = /\.(\w+)$/.exec(uri.split('?')[0]);
  return match ? match[1].toLowerCase() : 'jpg';
}

export function useUploadBodyPhoto() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async ({ slot, imageUri }: { slot: BodyPhotoSlot; imageUri: string }) => {
      if (!userId) throw new Error('Not signed in');

      const extension = guessExtension(imageUri);
      const contentType = `image/${extension === 'jpg' ? 'jpeg' : extension}`;
      // Deterministic (untimestamped) path so retaking a photo overwrites the
      // same object instead of accumulating orphaned files.
      const path = `${userId}/${slot}.${extension}`;

      const response = await fetch(imageUri);
      const arrayBuffer = await response.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('body-photos')
        .upload(path, arrayBuffer, { contentType, upsert: true });
      if (uploadError) throw uploadError;

      const { error: upsertError } = await supabase
        .from('body_photos')
        .upsert({ user_id: userId, slot, storage_path: path }, { onConflict: 'user_id,slot' });
      if (upsertError) throw upsertError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bodyPhotosQueryKey(userId) });
    },
  });
}

export function useDeleteBodyPhoto() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async ({ slot, storagePath }: { slot: BodyPhotoSlot; storagePath: string }) => {
      if (!userId) throw new Error('Not signed in');
      const { error: removeError } = await supabase.storage.from('body-photos').remove([storagePath]);
      if (removeError) throw removeError;
      const { error: deleteError } = await supabase
        .from('body_photos')
        .delete()
        .eq('user_id', userId)
        .eq('slot', slot);
      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bodyPhotosQueryKey(userId) });
    },
  });
}
