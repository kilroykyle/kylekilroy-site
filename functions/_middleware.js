// Send every old or duplicate host to the real site with a permanent (301) redirect,
// so Google drops the old copies and credits kilroyelectrical.com.
// Preview builds (<branch>.kylekilroy-com.pages.dev, <hash>.kylekilroy-com.pages.dev)
// are left alone; Cloudflare already marks them noindex.
const CANONICAL = 'kilroyelectrical.com';
const REDIRECT_HOSTS = new Set([
  'kylekilroy-com.pages.dev',
  'kylekilroy.com',
  'www.kylekilroy.com',
  'www.kilroyelectrical.com',
]);

export function canonicalRedirect(urlString) {
  const url = new URL(urlString);
  if (!REDIRECT_HOSTS.has(url.hostname.toLowerCase())) return null;
  return 'https://' + CANONICAL + url.pathname + url.search;
}

export async function onRequest(context) {
  // Fail open: if any Function code (this file or /api/*) throws, Cloudflare serves
  // the normal static file for the address instead of an "Error 1101" page.
  // The error is still written to the Functions logs. This does not cover platform
  // errors or CPU/memory limits, which happen outside this code.
  context.passThroughOnException();

  let target = null;
  try {
    target = canonicalRedirect(context.request.url);
  } catch (err) {
    console.error('canonical redirect check failed:', err && err.message);
  }
  if (target) {
    return new Response(null, {
      status: 301,
      headers: { Location: target, 'Cache-Control': 'public, max-age=3600' },
    });
  }
  return context.next();
}
