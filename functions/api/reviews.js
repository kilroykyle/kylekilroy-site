// GET /api/reviews: the newest Google reviews for Kilroy Electrical, straight from
// Google's Places API (New), so the key never reaches the browser.
//
// Off until two Cloudflare Pages settings exist (Settings > Variables and Secrets):
//   GOOGLE_PLACES_KEY  (secret)  an API key limited to "Places API (New)"
//   GOOGLE_PLACE_ID    (text)    the business's Google place ID
// Without them it answers 503 and the page keeps its built-in list.
//
// Google's rules for this data: show each reviewer's name, link back to Google,
// and do not store the reviews. So nothing is saved here, and the page only uses
// this when it shows reviewer names.

const FIELDS = 'rating,userRatingCount,googleMapsUri,reviews';

function json(body, status, cache) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cache || 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function onlyGoogleMaps(u) {
  return typeof u === 'string' && /^https:\/\/(www\.)?google\.com\/maps\//.test(u) ? u : null;
}

export async function onRequestGet({ env }) {
  const key = env.GOOGLE_PLACES_KEY;
  const placeId = env.GOOGLE_PLACE_ID;
  if (!key || !placeId || !/^[A-Za-z0-9_-]{10,300}$/.test(placeId)) {
    return json({ error: 'not set up' }, 503);
  }

  let data;
  try {
    const res = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(placeId), {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS },
    });
    if (!res.ok) return json({ error: 'google error' }, 502);
    data = await res.json();
  } catch (e) {
    return json({ error: 'google unreachable' }, 502);
  }

  const profile = onlyGoogleMaps(data.googleMapsUri);
  const reviews = (Array.isArray(data.reviews) ? data.reviews : [])
    .filter(r => r && r.text && r.text.text)
    .map(r => ({
      name: (r.authorAttribution && r.authorAttribution.displayName) || 'Google reviewer',
      stars: Math.max(1, Math.min(5, Math.round(Number(r.rating) || 5))),
      date: r.relativePublishTimeDescription || '',
      text: String(r.text.text).slice(0, 2000),
      link: onlyGoogleMaps(r.googleMapsUri) || profile,
    }));

  return json(
    {
      rating: Number(data.rating) || null,
      count: Number(data.userRatingCount) || reviews.length,
      profile,
      reviews,
    },
    200,
    // Short browser cache only, so a busy page doesn't call Google on every view.
    'public, max-age=900'
  );
}
