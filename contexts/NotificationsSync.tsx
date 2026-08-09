import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { notificationsQueryKey } from '../hooks/useNotifications';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

// Mounted once in app/_layout.tsx (not per-screen) — owns the single
// Supabase Realtime subscription for the signed-in user's notifications.
// Components read the data via useNotifications()'s React Query cache; this
// component's only job is invalidating that cache the instant Postgres
// reports a new row, so every mounted bell icon / the notifications list
// updates live without each of them opening its own duplicate channel.
export function NotificationsSync() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: notificationsQueryKey(userId) });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);

  return null;
}
