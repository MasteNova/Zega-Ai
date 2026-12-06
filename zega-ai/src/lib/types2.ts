export type Kind = 'attraction' | 'business' | 'essential';

export interface City { id: string; slug: string; name: string; region: string | null; center_lat: number | null; center_lng: number | null; tagline: string | null; }

export interface ListingImage { id: string; url: string; alt: string | null; status: string; sort: number; }

export interface Listing {
  id: string; city_id: string; kind: Kind; category_id: string | null; slug: string;
  name: string; summary: string | null; lat: number; lng: number;
  price_min: number | null; price_max: number | null; price_unit: string; currency: string;
  phone: string | null; whatsapp: string | null; external_links: Record<string, string>;
  publication_status: string; operational_status: string; opened_on: string | null;
  verification_status: string; last_verified_at: string | null; is_active: boolean; created_at: string;
  attraction_details?: any; hotel_details?: any; restaurant_details?: any; essential_details?: any; guide_details?: any;
  listing_images?: ListingImage[];
}

export interface Review { id: string; listing_id: string; user_id: string; rating: number; body: string | null; status: string; created_at: string; }
export interface Report { id: string; listing_id: string; report_type: string; note: string | null; status: string; created_at: string; }
export interface Claim { id: string; listing_id: string; business_role: string | null; contact_phone: string | null; status: string; created_at: string; }
export interface ChangeRequest { id: string; listing_id: string; diff: Record<string, unknown>; status: string; created_at: string; }
export interface EmergencyContact { id: string; kind: string; label: string; org: string | null; phone: string; }
export interface Dish { id: string; name_en: string; name_am: string | null; name_gamo: string | null; description: string | null; dietary_tags: string[]; typical_price_min: number | null; typical_price_max: number | null; verification_status: string; }

export const one = <T,>(x: T | T[] | null | undefined): T | null =>
  Array.isArray(x) ? x[0] ?? null : x ?? null;
