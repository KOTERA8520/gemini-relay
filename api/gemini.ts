// Vercel Serverless Function (Region: iad1 Washington DC 고정)
export const config = { runtime: 'edge', regions: ['iad1'] };

export default async function handler(req: Request) {
  const url = new URL(req.url);
  const targetPath = url.pathname.replace(/^\/api\/gemini/, '');
  const targetUrl = `https://generativelanguage.googleapis.com${targetPath}${url.search}`;

  return fetch(targetUrl, {
    method: req.method,
    headers: req.headers,
    body: req.body,
  });
}
