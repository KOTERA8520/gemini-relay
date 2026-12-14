// Vercel Edge Function (Region: iad1 Washington DC 고정)
export const config = {
  runtime: 'edge',
  regions: ['iad1'],
};

export default async function handler(req: Request) {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ ok: true, region: 'iad1', message: 'Gemini US Relay Ready' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const expectedSecret = process.env.RELAY_SECRET || '';
  if (expectedSecret) {
    const providedSecret = req.headers.get('x-relay-secret') || '';
    if (providedSecret !== expectedSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  const url = new URL(req.url);
  const queryPath = (url.searchParams.get('path') || '').trim();
  const rawPath = queryPath
    ? queryPath.startsWith('/')
      ? queryPath
      : `/${queryPath}`
    : url.pathname.replace(/^\/api\/gemini/, '');

  if (!rawPath.startsWith('/v1beta/models/')) {
    return new Response(
      JSON.stringify({ error: 'Invalid path. Expected /v1beta/models/...' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const apiKey = req.headers.get('x-goog-api-key') || '';
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Missing x-goog-api-key' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const forwardParams = new URLSearchParams(url.searchParams);
  forwardParams.delete('path');
  const queryString = forwardParams.toString();
  const targetUrl = `https://generativelanguage.googleapis.com${rawPath}${
    queryString ? `?${queryString}` : ''
  }`;

  const bodyText = await req.text();

  const upstreamRes = await fetch(targetUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: bodyText,
  });

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers: {
      'Content-Type':
        upstreamRes.headers.get('Content-Type') || 'application/json; charset=utf-8',
    },
  });
}
