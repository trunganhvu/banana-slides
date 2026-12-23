/**
 * Serves the ad-free workspace SPA shell (dist/app.html via /app) directly at
 * the requested protected route with HTTP 200 and X-Robots-Tag: noindex, nofollow.
 *
 * Using a route-specific Pages Function avoids Cloudflare Pages' automatic 308
 * .html-stripping redirect on _redirects targets, preserving the browser URL
 * (/history, /settings, /admin, /project/*) for authenticated deep links and reloads.
 */

export async function serveAppShell(context) {
  const { request, env } = context;

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const fetchInit = {
    method: 'GET',
    headers: { Accept: 'text/html' },
  };

  let assetResponse = await env.ASSETS.fetch(new Request(new URL('/app', request.url).toString(), fetchInit));

  if (assetResponse.status >= 300 && assetResponse.status < 400) {
    const location = assetResponse.headers.get('Location');
    if (location) {
      assetResponse = await env.ASSETS.fetch(
        new Request(new URL(location, request.url).toString(), fetchInit),
      );
    }
  } else if (assetResponse.status === 404) {
    assetResponse = await env.ASSETS.fetch(new Request(new URL('/app.html', request.url).toString(), fetchInit));
  }

  const headers = new Headers(assetResponse.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'no-cache');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'SAMEORIGIN');

  return new Response(request.method === 'HEAD' ? null : assetResponse.body, {
    status: assetResponse.ok ? 200 : assetResponse.status,
    headers,
  });
}
