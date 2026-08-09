// Mobile (React Native) requests aren't subject to CORS, but `expo start
// --web` is a real target in this repo's package.json scripts, so both
// Edge Functions still need to answer CORS preflight correctly.
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
