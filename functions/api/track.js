// functions/api/track.js
// Tracks portfolio page visits in Supabase (privacy-friendly, no cookies)

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();
    const { event, page } = body;

    await fetch(`${env.SUPABASE_URL}/rest/v1/portfolio_visits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': env.SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${env.SUPABASE_ANON_KEY}`,
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify({
        event: event || 'page_view',
        page: page || '/',
        timestamp: new Date().toISOString(),
        country: request.cf?.country || 'unknown',
        city: request.cf?.city || 'unknown',
      }),
    });

    return new Response('ok', { status: 200 });
  } catch (e) {
    return new Response('ok', { status: 200 }); // Always return 200 for analytics
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
