import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryCache, QueryClient } from '@tanstack/react-query';

// staleTime keeps cached reads showing instantly without a network round trip;
// gcTime is how long unused data survives in memory/storage before eviction —
// generous here so the AsyncStorage-persisted cache is still useful cold-start.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 60 * 24,
      // 2 retries (not 1): the most common real-world failure this covers is
      // Supabase's PGRST303 "JWT issued at future" — a brief clock-skew
      // rejection of a just-issued token (most likely right after sign-up/
      // sign-in) that self-resolves within a second or two as real time
      // catches up. The extra retry buys a bit more margin for that.
      retry: 2,
    },
  },
  // Centralized logging: fires once per query, only after all retries are
  // exhausted — not on every individual attempt. Query hooks used to
  // console.error from inside their own queryFn before re-throwing (see
  // hooks/usePosts.ts's PGRST201 history in CLAUDE.md for why that logging
  // exists at all), but that logs on every failed attempt, including ones a
  // transient error like the above recovers from moments later — which is
  // why a self-healing clock-skew blip was still surfacing as a scary red
  // LogBox. Don't re-add per-attempt console.error inside individual
  // queryFns; this is the one place that should log query failures.
  queryCache: new QueryCache({
    onError: (error, query) => {
      console.error(`[${String(query.queryKey[0])}] query failed:`, error);
    },
  }),
});

export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'vesta-query-cache',
});
