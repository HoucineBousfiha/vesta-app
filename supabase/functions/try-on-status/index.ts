// Proxies fashn.ai's prediction-status check so FASHN_API_KEY never has to
// reach the client. Paired with try-on-submit — see that function's header
// comment and CLAUDE.md's Try On AI section for the overall flow.
//
// No user-identity check here beyond the platform's own default JWT
// verification (a signed-in caller is still required to reach this code at
// all): the prediction id is an opaque, unguessable value from fashn.ai, and
// the response contains nothing per-user beyond what that id already scopes.
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

const FASHN_API_KEY = Deno.env.get('FASHN_API_KEY')!;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { predictionId } = await req.json();
    if (typeof predictionId !== 'string' || !predictionId) {
      return jsonResponse({ error: 'predictionId is required.' }, 400);
    }

    const fashnResponse = await fetch(`https://api.fashn.ai/v1/status/${predictionId}`, {
      headers: { Authorization: `Bearer ${FASHN_API_KEY}` },
    });
    const fashnData = await fashnResponse.json();

    if (!fashnResponse.ok) {
      console.error('[try-on-status] fashn.ai /v1/status failed:', fashnData);
      return jsonResponse(
        { error: fashnData.error?.message ?? 'Could not check try-on status.' },
        502
      );
    }

    return jsonResponse({
      status: fashnData.status,
      outputUrl: fashnData.output?.[0] ?? null,
      error: fashnData.error?.message ?? null,
    });
  } catch (error) {
    console.error('[try-on-status] unexpected error:', error);
    return jsonResponse({ error: 'Something went wrong checking your try-on.' }, 500);
  }
});
