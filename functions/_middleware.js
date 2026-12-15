// functions/_middleware.js

function applyHeaders(headers) {
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Token, X-Webhook-Secret');
  headers.set('X-Content-Type-Options', 'nosniff');
}

export async function onRequest(context) {
  const { request, env } = context;

  // Handle CORS preflight cleanly
  if (request.method === 'OPTIONS') {
    const headers = new Headers();
    applyHeaders(headers);
    return new Response(null, { status: 204, headers });
  }

  let response = await context.next();

  // SPA Deep-Link Fallback (HTTP 200) on Cloudflare Pages:
  // Because 404.html exists at root for GitHub Pages subpath hosting, Cloudflare Pages serves 404.html
  // for extensionless SPA routes (/about, /shop, /events, /admin). Serve index.html with 200 at the Edge.
  if (request.method === 'GET' && response.status === 404 && env?.ASSETS) {
    const url = new URL(request.url);
    const path = url.pathname;
    const isApi = path.startsWith('/api/');
    const lastSegment = path.split('/').pop() || '';
    const hasExtension = lastSegment.includes('.');

    if (!isApi && !hasExtension) {
      try {
        const indexUrl = new URL('/index.html', url.origin);
        const assetRes = await env.ASSETS.fetch(new Request(indexUrl.toString(), {
          method: 'GET',
          headers: request.headers
        }));
        if (assetRes.ok) {
          response = new Response(assetRes.body, {
            status: 200,
            headers: new Headers(assetRes.headers)
          });
        }
      } catch {
        // Fall through to original 404 response
      }
    }
  }

  // Clone headers safely so immutable responses never throw
  const newHeaders = new Headers(response.headers);
  applyHeaders(newHeaders);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}
