import { isConfigured, requireClient } from './supabase';
import { cached, readCache, writeCache } from './cache';
import { getDeviceId } from './device';
import {
  DEMO_CITIES,
  DEMO_DISHES,
  DEMO_EMERGENCY_CONTACTS,
  DEMO_LISTINGS
} from './demoCatalog';
import type { Listing, Kind, City, Review, Report, EmergencyContact, Dish, Claim, ChangeRequest } from './types2';

const unwrap = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};

const DETAIL_SELECT = '*, attraction_details(*), hotel_details(*), restaurant_details(*), essential_details(*), guide_details(*), listing_images(*)';

export const listCities = () =>
  isConfigured
    ? cached('cities', async () => unwrap(await requireClient().from('cities').select('*').eq('is_active', true)) as City[])
    : Promise.resolve(DEMO_CITIES);

export async function getCityBySlug(slug: string): Promise<City | null> {
  const cities = await listCities();
  return cities.find((c) => c.slug === slug) ?? null;
}

export const listListings = (kind: Kind, category?: string) =>
  isConfigured
    ? cached(`listings:${kind}:${category ?? 'all'}`, async () => {
        let q = requireClient().from('listings').select('*, listing_images(*), essential_details(*), hotel_details(*), restaurant_details(*)')
          .eq('kind', kind).eq('publication_status', 'published').eq('is_active', true);
        if (category) q = q.eq('category_id', category);
        return unwrap(await q.order('name')) as Listing[];
      })
    : Promise.resolve(
        DEMO_LISTINGS.filter((l) => l.kind === kind && (!category || l.category_id === category))
      );

export async function getListing(id: string): Promise<Listing> {
  if (!isConfigured) {
    const hit = DEMO_LISTINGS.find((l) => l.id === id || l.slug === id);
    if (!hit) throw new Error('Listing not found.');
    return hit;
  }
  return unwrap(await requireClient().from('listings').select(DETAIL_SELECT).eq('id', id).single()) as Listing;
}

export async function searchListings(opts: {
  query?: string; kind?: Kind | null; category?: string | null; priceMax?: number | null;
  nearLat?: number | null; nearLng?: number | null; radiusKm?: number | null; cityId?: string | null;
}): Promise<Listing[]> {
  if (!isConfigured) {
    const q = (opts.query ?? '').trim().toLowerCase();
    return DEMO_LISTINGS.filter((l) => {
      if (opts.kind && l.kind !== opts.kind) return false;
      if (opts.category && l.category_id !== opts.category) return false;
      if (opts.priceMax != null && (l.price_min ?? 0) > opts.priceMax) return false;
      if (q && !`${l.name} ${l.summary ?? ''} ${l.category_id ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }
  return unwrap(await requireClient().rpc('search_listings', {
    p_city: opts.cityId ?? null, p_query: opts.query ?? '', p_kind: opts.kind ?? null,
    p_category: opts.category ?? null, p_price_max: opts.priceMax ?? null,
    p_near_lat: opts.nearLat ?? null, p_near_lng: opts.nearLng ?? null, p_radius_km: opts.radiusKm ?? null
  })) as Listing[];
}

export async function whatsNew(): Promise<Listing[]> {
  if (!isConfigured) return DEMO_LISTINGS.slice(0, 4);
  return unwrap(await requireClient().from('listings').select('*, listing_images(*)')
    .eq('publication_status', 'published').eq('is_active', true).eq('verification_status', 'verified')
    .or('operational_status.eq.newly_opened,opened_on.gte.' + new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10))
    .order('opened_on', { ascending: false }).limit(30)) as Listing[];
}

export const listDishes = () =>
  isConfigured
    ? cached('dishes', async () => unwrap(await requireClient().from('dishes').select('*').eq('is_active', true)) as Dish[])
    : Promise.resolve(DEMO_DISHES);

// saves
export async function listSavedPlaces(userId: string): Promise<Listing[]> {
  const rows = unwrap(await requireClient().from('saved_places').select('listing_id').eq('user_id', userId)) as { listing_id: string }[];
  if (!rows.length) return [];
  return unwrap(await requireClient().from('listings').select('*, listing_images(*)').in('id', rows.map((r) => r.listing_id))) as Listing[];
}
export async function toggleSave(userId: string, listingId: string, saved: boolean) {
  if (saved) unwrap(await requireClient().from('saved_places').delete().eq('user_id', userId).eq('listing_id', listingId));
  else unwrap(await requireClient().from('saved_places').insert({ user_id: userId, listing_id: listingId }));
}
export const isSaved = (userId: string, listingId: string) =>
  readCache<string[]>(`saves:${userId}`)?.includes(listingId) ?? false;
export function rememberSave(userId: string, listingId: string, saved: boolean) {
  const cur = readCache<string[]>(`saves:${userId}`) ?? [];
  writeCache(`saves:${userId}`, saved ? [...new Set([...cur, listingId])] : cur.filter((x) => x !== listingId));
}

// reviews & reports
export async function listReviews(listingId: string): Promise<Review[]> {
  if (!isConfigured) return [];
  return unwrap(await requireClient().from('reviews').select('*').eq('listing_id', listingId).eq('status', 'approved').order('created_at', { ascending: false })) as Review[];
}
export async function submitReview(userId: string, listingId: string, rating: number, body: string) {
  unwrap(await requireClient().from('reviews').insert({ listing_id: listingId, user_id: userId, rating, body, status: 'pending' }));
}
export async function submitReport(listingId: string, report_type: string, note: string) {
  unwrap(await requireClient().from('reports').insert({ listing_id: listingId, device_id: getDeviceId(), report_type, note, status: 'pending' }));
}

// owner portal
export async function myClaims(userId: string): Promise<Claim[]> {
  return unwrap(await requireClient().from('listing_claims').select('*').eq('user_id', userId).order('created_at', { ascending: false })) as Claim[];
}
export async function submitClaim(userId: string, listingId: string, role: string, phone: string, evidence: string) {
  unwrap(await requireClient().from('listing_claims').insert({ listing_id: listingId, user_id: userId, business_role: role, contact_phone: phone, evidence, status: 'pending' }));
}
export async function myOwnedIds(userId: string): Promise<string[]> {
  const rows = unwrap(await requireClient().from('listing_owners').select('listing_id').eq('user_id', userId)) as { listing_id: string }[];
  return rows.map((r) => r.listing_id);
}
export async function myChanges(userId: string): Promise<ChangeRequest[]> {
  return unwrap(await requireClient().from('listing_change_requests').select('*').eq('submitted_by', userId).order('created_at', { ascending: false })) as ChangeRequest[];
}
export async function submitChange(userId: string, listingId: string, diff: Record<string, unknown>) {
  unwrap(await requireClient().from('listing_change_requests').insert({ listing_id: listingId, submitted_by: userId, diff, status: 'pending' }));
}

// safety
export async function emergencyContacts(cityId: string): Promise<EmergencyContact[]> {
  if (!isConfigured) return DEMO_EMERGENCY_CONTACTS;
  return cached(`contacts:${cityId}`, async () =>
    unwrap(await requireClient().from('emergency_contacts').select('*').eq('city_id', cityId).eq('verification_status', 'verified').eq('is_active', true)) as EmergencyContact[]);
}
export async function appendSosLocation(id: string, token: string, lat: number, lng: number, acc: number | null) {
  unwrap(await requireClient().rpc('append_sos_location', { p_id: id, p_token: token, p_lat: lat, p_lng: lng, p_acc: acc }));
}

// analytics
export function track(event_type: string, listing_id?: string | null, city_id?: string | null, meta?: Record<string, unknown>) {
  if (!isConfigured) return;
  requireClient().from('analytics_events').insert({ event_type, listing_id: listing_id ?? null, city_id: city_id ?? null, session_id: getDeviceId(), meta: meta ?? {} }).then(() => {});
}

// buddy
export interface BuddyListingRef { id: string; name: string; category_id: string | null; kind: Kind; }
export interface BuddyDishRef { id: string; name_en: string; }

export async function askBuddy(question: string, lang: string): Promise<{
  answer: string;
  listing_ids: string[];
  listings?: BuddyListingRef[];
  dish_ids: string[];
  dishes?: BuddyDishRef[];
}> {
  const { data, error } = await requireClient().functions.invoke('travel-buddy', { body: { question, lang } });
  if (error) throw error;
  return data as {
    answer: string;
    listing_ids: string[];
    listings?: BuddyListingRef[];
    dish_ids: string[];
    dishes?: BuddyDishRef[];
  };
}

// admin
export async function adminListings(kind?: Kind): Promise<Listing[]> {
  let q = requireClient().from('listings').select(DETAIL_SELECT).order('created_at', { ascending: false });
  if (kind) q = q.eq('kind', kind);
  return unwrap(await q.limit(200)) as Listing[];
}
export async function adminSaveListing(common: Record<string, unknown>, detail: { table: string; row: Record<string, unknown> } | null) {
  const row = unwrap(await requireClient().from('listings').upsert(common).select('id').single()) as { id: string };
  if (detail) unwrap(await requireClient().from(detail.table).upsert({ ...detail.row, listing_id: row.id }));
  return row.id;
}
export async function adminSetListing(id: string, patch: Record<string, unknown>) {
  unwrap(await requireClient().from('listings').update(patch).eq('id', id));
}
export async function adminVerify(id: string) {
  unwrap(await requireClient().from('listings').update({ verification_status: 'verified', last_verified_at: new Date().toISOString() }).eq('id', id));
}
export async function adminReviews(): Promise<Review[]> {
  return unwrap(await requireClient().from('reviews').select('*').order('created_at', { ascending: false }).limit(100)) as Review[];
}
export async function adminReports(): Promise<Report[]> {
  return unwrap(await requireClient().from('reports').select('*').order('created_at', { ascending: false }).limit(100)) as Report[];
}
export async function adminClaims(): Promise<Claim[]> {
  return unwrap(await requireClient().from('listing_claims').select('*').order('created_at', { ascending: false }).limit(100)) as Claim[];
}
export async function adminChanges(): Promise<ChangeRequest[]> {
  return unwrap(await requireClient().from('listing_change_requests').select('*').order('created_at', { ascending: false }).limit(100)) as ChangeRequest[];
}
export async function reviewClaim(id: string, approve: boolean) { unwrap(await requireClient().rpc('review_claim', { p_id: id, p_approve: approve })); }
export async function applyChange(id: string, approve: boolean, note: string) { unwrap(await requireClient().rpc('apply_change_request', { p_id: id, p_approve: approve, p_note: note })); }
export async function moderateReview(id: string, status: string) { unwrap(await requireClient().from('reviews').update({ status }).eq('id', id)); }
export async function moderateReport(id: string, status: string) { unwrap(await requireClient().from('reports').update({ status }).eq('id', id)); }
export async function analyticsDaily(): Promise<any[]> { return unwrap(await requireClient().from('analytics_daily').select('*').limit(60)); }
export async function topListings(): Promise<any[]> { return unwrap(await requireClient().from('top_listings').select('*').limit(20)); }
export async function staleListings(): Promise<any[]> { return unwrap(await requireClient().from('stale_listings').select('*').limit(50)); }
