import { useMutation, useQueryClient } from '@tanstack/react-query';
import { File } from 'expo-file-system';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { tryOnHistoryQueryKey } from './useTryOnHistory';

export type TryOnResult = { outputUrl: string };

const POLL_INTERVAL_MS = 2500;
// ~150s ceiling before giving up and telling the user to retry, rather than
// polling forever. Raised from 40 attempts (~100s) alongside try-on-submit's
// mode: 'quality' switch, which trades speed for fidelity.
const MAX_POLL_ATTEMPTS = 60;
// Regenerated on every history refetch — just needs to survive from
// "just generated" through however long the user stays on this screen.
const RESULT_SIGNED_URL_TTL_SECONDS = 60 * 60;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function guessExtension(uri: string): string {
  const match = /\.(\w+)$/.exec(uri.split('?')[0]);
  return match ? match[1].toLowerCase() : 'jpg';
}

async function imageUriToDataUri(uri: string): Promise<string> {
  const base64 = await new File(uri).base64();
  const extension = guessExtension(uri);
  const mime = extension === 'jpg' ? 'jpeg' : extension;
  return `data:image/${mime};base64,${base64}`;
}

// supabase-js throws a FunctionsHttpError (not a plain error message) when
// an Edge Function responds with a non-2xx status — the JSON body with the
// actual `{ error: "..." }` message is only reachable via its `.context`
// Response. This normalizes both that case and a transport-level failure
// (network drop, function not deployed, etc.) into a single readable string.
async function readFunctionError(error: unknown, fallback: string): Promise<string> {
  const context = (error as { context?: Response })?.context;
  if (context) {
    try {
      const body = await context.json();
      if (typeof body?.error === 'string') return body.error;
    } catch {
      // Body wasn't JSON — fall through to the generic message below.
    }
  }
  return error instanceof Error ? error.message : fallback;
}

// Downloads the generated image from fashn.ai's CDN and re-uploads it into
// the caller's own `try-on-results` Storage bucket, recording a
// try_on_results row — so History doesn't depend on that CDN link staying
// valid indefinitely, and so every successful generation automatically
// becomes part of history with no separate "save" step.
async function saveResultToHistory(userId: string, sourceUrl: string): Promise<string> {
  const response = await fetch(sourceUrl);
  const arrayBuffer = await response.arrayBuffer();
  const extension = guessExtension(sourceUrl);
  const contentType = `image/${extension === 'jpg' ? 'jpeg' : extension}`;
  const path = `${userId}/${Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from('try-on-results')
    .upload(path, arrayBuffer, { contentType });
  if (uploadError) throw uploadError;

  const { error: insertError } = await supabase
    .from('try_on_results')
    .insert({ user_id: userId, storage_path: path });
  if (insertError) throw insertError;

  const { data: signedData, error: signedError } = await supabase.storage
    .from('try-on-results')
    .createSignedUrl(path, RESULT_SIGNED_URL_TTL_SECONDS);
  if (signedError || !signedData) throw signedError ?? new Error('Could not access your saved result.');

  return signedData.signedUrl;
}

export function useGenerateTryOn() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (garmentImageUri: string): Promise<TryOnResult> => {
      if (!userId) throw new Error('Not signed in');

      const garmentImageBase64 = await imageUriToDataUri(garmentImageUri);

      const { data: submitData, error: submitError } = await supabase.functions.invoke(
        'try-on-submit',
        { body: { garmentImageBase64 } }
      );
      if (submitError) {
        throw new Error(await readFunctionError(submitError, 'Could not start your try-on.'));
      }
      if (submitData?.error) throw new Error(submitData.error);
      const predictionId = submitData?.predictionId;
      if (!predictionId) throw new Error('Try-on did not start. Please try again.');

      for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
        await sleep(POLL_INTERVAL_MS);

        const { data: statusData, error: statusError } = await supabase.functions.invoke(
          'try-on-status',
          { body: { predictionId } }
        );
        if (statusError) {
          throw new Error(await readFunctionError(statusError, 'Could not check your try-on.'));
        }
        if (statusData?.error) throw new Error(statusData.error);

        if (statusData?.status === 'completed' && statusData.outputUrl) {
          const savedUrl = await saveResultToHistory(userId, statusData.outputUrl);
          return { outputUrl: savedUrl };
        }
        if (statusData?.status === 'failed') {
          throw new Error('Try-on generation failed. Please try a different photo.');
        }
        // starting | in_queue | processing — keep polling.
      }

      throw new Error('Try-on is taking longer than expected. Please try again.');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tryOnHistoryQueryKey(userId) });
    },
  });
}
