// Starts a virtual try-on generation via fashn.ai (https://fashn.ai).
//
// The client sends the garment photo it just captured/picked as a base64
// data URI (never persisted anywhere — matches how try-on.tsx already
// treats captured/picked photos as ephemeral, local-state-only). This
// function pairs it with the caller's own `front` body photo (private
// Storage, read here via the service role key, not exposed to the client)
// and forwards both to fashn.ai as a single "start" request, returning the
// prediction id for the client to poll via try-on-status.
//
// The FASHN_API_KEY secret must never be readable by the client — that's
// the entire reason this proxy exists (see CLAUDE.md's Try On AI section).
import { createClient } from 'npm:@supabase/supabase-js@2';

import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

const FASHN_API_KEY = Deno.env.get('FASHN_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// Signed URL only needs to survive long enough for fashn.ai to fetch it once
// at the start of generation — not for the whole poll loop.
const MODEL_IMAGE_SIGNED_URL_TTL_SECONDS = 60 * 10;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header.' }, 401);
    }

    // Service role client: needed to read the private body-photos bucket
    // regardless of RLS, and to resolve the caller's identity from their JWT.
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: userData, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    if (userError || !userData.user) {
      return jsonResponse({ error: 'Not signed in.' }, 401);
    }
    const userId = userData.user.id;

    const { garmentImageBase64 } = await req.json();
    if (typeof garmentImageBase64 !== 'string' || !garmentImageBase64) {
      return jsonResponse({ error: 'garmentImageBase64 is required.' }, 400);
    }

    const { data: photoRow, error: photoError } = await supabase
      .from('body_photos')
      .select('storage_path')
      .eq('user_id', userId)
      .eq('slot', 'front')
      .maybeSingle();
    if (photoError) {
      console.error('[try-on-submit] body_photos lookup failed:', photoError);
      return jsonResponse({ error: 'Could not look up your body photo.' }, 500);
    }
    if (!photoRow) {
      return jsonResponse(
        { error: 'Add a front body photo in your profile before using Try On.' },
        400
      );
    }

    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from('body-photos')
      .createSignedUrl(photoRow.storage_path, MODEL_IMAGE_SIGNED_URL_TTL_SECONDS);
    if (signedUrlError || !signedUrlData) {
      console.error('[try-on-submit] signed URL failed:', signedUrlError);
      return jsonResponse({ error: 'Could not access your body photo.' }, 500);
    }

    const fashnResponse = await fetch('https://api.fashn.ai/v1/run', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${FASHN_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model_name: 'tryon-max',
        inputs: {
          // Try-On Max's schema differs from v1.6's: model_image + product_image
          // (not garment_image), no category/segmentation_free/garment_photo_type
          // fields at all, and generation_mode (not mode) for the quality/speed
          // tradeoff. Don't copy v1.6's field names here if this ever needs
          // touching again — they're genuinely different endpoints.
          model_image: signedUrlData.signedUrl,
          product_image: garmentImageBase64,
          generation_mode: 'quality',
        },
      }),
    });
    const fashnData = await fashnResponse.json();

    if (!fashnResponse.ok || fashnData.error || !fashnData.id) {
      console.error('[try-on-submit] fashn.ai /v1/run failed:', fashnData);
      return jsonResponse(
        { error: fashnData.error?.message ?? 'Try-on request failed. Please try again.' },
        502
      );
    }

    return jsonResponse({ predictionId: fashnData.id });
  } catch (error) {
    console.error('[try-on-submit] unexpected error:', error);
    return jsonResponse({ error: 'Something went wrong starting your try-on.' }, 500);
  }
});
