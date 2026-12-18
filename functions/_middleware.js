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
  const target = canonicalRedirect(context.request.url);
  if (target) {
    return new Response(null, {
      status: 301,
      headers: { Location: target, 'Cache-Control': 'public, max-age=3600' },
    });
  }
  return context.next();
}
