import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { z } from 'npm:zod@3.23.8';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Cache-Control': 'no-store', 'Content-Type': 'application/json' }
  });
const Input = z.object({ listingIds: z.array(z.string().uuid()).min(1).max(12) });
const IMAGE_CATEGORIES = new Set(['hotel', 'lodge', 'resort', 'restaurant', 'juice', 'cafe']);
const GENERIC_NAME_PARTS = new Set(['hotel', 'lodge', 'resort', 'restaurant', 'cafe', 'arba', 'minch', 'ethiopia', 'fresh', 'fish', 'bar', 'spa']);

type GooglePhoto = {
  url: string;
  placeUrl: string;
  authors: { name: string; url: string }[];
};

function fetchWithTimeout(url: string, init: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

function nameHasMatch(listingName: string, placeName: string) {
  const tokens = (value: string) => value.normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2 && !GENERIC_NAME_PARTS.has(token));
  const listingTokens = tokens(listingName);
  const placeTokens = new Set(tokens(placeName));
  return listingTokens.length > 0 && listingTokens.some((token) => placeTokens.has(token));
}

function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(bLat - aLat);
  const dLng = radians(bLng - aLng);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(aLat)) * Math.cos(radians(bLat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function safeGoogleUrl(value: string | undefined, hostSuffix: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.startsWith('//') ? `https:${value}` : value);
    return url.protocol === 'https:' && url.hostname.endsWith(hostSuffix) ? url.toString() : null;
  } catch {
    return null;
  }
}

async function getListingPhoto(listing: {
  id: string;
  name: string;
  lat: number;
  lng: number;
}, apiKey: string): Promise<[string, GooglePhoto] | null> {
  const search = await fetchWithTimeout('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.displayName,places.location,places.photos,places.googleMapsUri'
    },
    body: JSON.stringify({
      textQuery: `${listing.name}, Arba Minch, Ethiopia`,
      maxResultCount: 1,
      locationBias: {
        circle: { center: { latitude: listing.lat, longitude: listing.lng }, radius: 4000 }
      }
    })
  });
  if (!search.ok) throw new Error(`google_places_search_${search.status}`);

  const result = await search.json();
  const place = result?.places?.[0];
  const photoName = place?.photos?.[0]?.name;
  if (!photoName || !nameHasMatch(listing.name, place?.displayName?.text ?? '')) return null;

  const location = place.location;
  if (location?.latitude != null && location?.longitude != null
    && distanceKm(listing.lat, listing.lng, location.latitude, location.longitude) > 15) return null;

  if (!/^places\/[^/]+\/photos\/[^/]+$/.test(photoName)) return null;
  const encodedName = photoName.split('/').map(encodeURIComponent).join('/');
  const mediaUrl = new URL(`https://places.googleapis.com/v1/${encodedName}/media`);
  mediaUrl.searchParams.set('maxWidthPx', '1000');
  mediaUrl.searchParams.set('skipHttpRedirect', 'true');
  mediaUrl.searchParams.set('key', apiKey);
  const media = await fetchWithTimeout(mediaUrl.toString(), { method: 'GET' });
  if (!media.ok) throw new Error(`google_places_photo_${media.status}`);

  const mediaResult = await media.json();
  const photoUrl = safeGoogleUrl(mediaResult?.photoUri, '.googleusercontent.com');
  const placeUrl = safeGoogleUrl(place.googleMapsUri, '.google.com');
  if (!photoUrl || !placeUrl) return null;

  const authors = (place.photos[0].authorAttributions ?? [])
    .map((author: { displayName?: string; uri?: string }) => ({
      name: String(author.displayName ?? ''),
      url: safeGoogleUrl(author.uri, '.google.com')
    }))
    .filter((author: { name: string; url: string | null }): author is { name: string; url: string } =>
      Boolean(author.name && author.url));

  return [listing.id, { url: photoUrl, placeUrl, authors }];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const parsed = Input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: 'invalid_input' }, 400);

  const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
  if (!apiKey) return json({ error: 'photos_unavailable', reason: 'missing_google_api_key' }, 503);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const { data: allowed, error: rateError } = await db.rpc('check_rate_limit', {
    p_key: `google-photos:${ip}`, p_max: 20, p_window_seconds: 3600
  });
  if (rateError) return json({ error: 'rate_limit_check_failed' }, 502);
  if (allowed === false) return json({ error: 'rate_limited' }, 429);

  const { data: listings, error: listingsError } = await db.from('listings')
    .select('id,name,category_id,lat,lng')
    .in('id', [...new Set(parsed.data.listingIds)])
    .eq('kind', 'business')
    .eq('publication_status', 'published')
    .eq('is_active', true);
  if (listingsError) return json({ error: 'listing_lookup_failed' }, 502);

  const eligible = (listings ?? []).filter((listing) => IMAGE_CATEGORIES.has(listing.category_id ?? ''));
  try {
    const results = await Promise.all(eligible.map((listing) => getListingPhoto(listing, apiKey)));
    const photos = Object.fromEntries(results.filter((item): item is [string, GooglePhoto] => item !== null));
    return json({ photos });
  } catch (error) {
    return json({
      error: 'google_photos_unavailable',
      reason: error instanceof Error ? error.message : 'unknown'
    }, 502);
  }
});
