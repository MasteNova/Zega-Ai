-- Phase 2 privilege fix. Your project has default privileges stripped, so every new
-- table/view needs explicit GRANTs. RLS still enforces row-level access.
-- Run AFTER 0014–0019 (the Phase 2 schema migrations).

grant usage on schema public to anon, authenticated, service_role;

-- ---------- authenticated + service_role: full table privileges (RLS gates rows) ----------
grant select, insert, update, delete on
  public.cities, public.listing_categories, public.listings,
  public.attraction_details, public.hotel_details, public.restaurant_details,
  public.essential_details, public.guide_details,
  public.dishes, public.restaurant_dishes, public.listing_images, public.listing_translations,
  public.reviews, public.reports, public.listing_claims, public.listing_owners,
  public.listing_change_requests, public.saved_places, public.emergency_contacts,
  public.sos_location_updates, public.analytics_events
to authenticated, service_role;

-- ---------- anon: least-privilege read on public catalog + the two anon write surfaces ----------
grant select on
  public.cities, public.listing_categories, public.listings,
  public.attraction_details, public.hotel_details, public.restaurant_details,
  public.essential_details, public.guide_details,
  public.dishes, public.restaurant_dishes, public.listing_images, public.listing_translations,
  public.emergency_contacts, public.reviews
to anon;

grant insert on public.reports, public.analytics_events to anon;

-- ---------- views ----------
-- destinations is security_invoker=true, so anon also needs SELECT on the underlying
-- listings/cities/attraction_details/listing_images (granted above).
grant select on public.destinations to anon, authenticated, service_role;
grant select on public.analytics_daily, public.top_listings, public.stale_listings
to authenticated, service_role;

-- ---------- sequences (identity/serial) ----------
grant usage, select on all sequences in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated;

-- ---------- functions ----------
grant execute on function public.search_listings(uuid,text,text,text,numeric,float8,float8,float8) to anon, authenticated, service_role;
grant execute on function public.haversine_km(float8,float8,float8,float8) to anon, authenticated, service_role;
grant execute on function public.review_claim(uuid,boolean) to authenticated, service_role;
grant execute on function public.apply_change_request(uuid,boolean,text) to authenticated, service_role;
grant execute on function public.append_sos_location(uuid,text,float8,float8,float8) to anon, authenticated, service_role;
grant execute on function public.owner_listing_stats(uuid) to authenticated, service_role;
grant execute on function public.analytics_rate() to service_role;

-- rate limiter stays service-role-only (definer triggers/RPCs call it as owner)
revoke execute on function public.check_rate_limit(text,int,int) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text,int,int) to service_role;

-- ---------- hardening: legacy tables are no longer read by the app ----------
revoke select, insert, update, delete on public.destinations_legacy, public.service_providers_legacy from anon, authenticated;

-- ---------- prevent recurrence on future migrations ----------
-- Adjust `for role postgres` if your migration runner uses a different role.
alter default privileges for role postgres in schema public
  grant select on tables to anon;
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to service_role;
