-- Backfill legacy data into listings, then expose a compatibility view so the live MVP keeps working.
insert into public.listings
  (city_id,kind,category_id,slug,name,summary,lat,lng,price_min,price_max,price_unit,currency,
   publication_status,operational_status,verification_status,last_verified_at,is_active,created_at)
select c.id,'attraction',d.category_id,d.slug,d.name,d.description,d.lat,d.lng,
  d.entry_fee_min,d.entry_fee_max,'entry',d.currency,'published','open',
  case when d.is_verified then 'verified' else 'unverified' end,
  d.last_verified_at,d.is_active,d.created_at
from public.destinations d
cross join (select id from public.cities where slug='arba-minch') c;

insert into public.attraction_details
  (listing_id,visit_minutes,fee_domestic_min,fee_domestic_max,fee_international_min,fee_international_max,
   opening_hours,safety_notes,accessibility,local_tips,interests)
select l.id,d.visit_minutes,d.entry_fee_min,d.entry_fee_max,d.entry_fee_min,d.entry_fee_max,
  d.opening_hours,d.safety_notes,d.accessibility,d.local_tips,d.interests
from public.destinations d join public.listings l on l.slug=d.slug and l.kind='attraction';

insert into public.listing_images (listing_id,url,source,status,sort)
select l.id,d.image_url,'admin','approved',0
from public.destinations d join public.listings l on l.slug=d.slug and l.kind='attraction'
where d.image_url is not null;

-- providers -> business listings
insert into public.listings
  (city_id,kind,category_id,slug,name,summary,lat,lng,phone,publication_status,verification_status,is_active,created_at)
select c.id,'business',
  case p.category when 'bajaj' then 'transport' else p.category end,
  'provider-'||left(p.id::text,8), p.name, p.description,
  coalesce(p.lat,6.02), coalesce(p.lng,37.55), p.phone,
  case when p.is_active then 'published' else 'hidden' end,
  case when p.is_verified then 'verified' else 'unverified' end, p.is_active, p.created_at
from public.service_providers p
cross join (select id from public.cities where slug='arba-minch') c;

insert into public.guide_details (listing_id,service_areas)
select l.id,p.location from public.service_providers p
join public.listings l on l.slug='provider-'||left(p.id::text,8)
where p.category in ('guide','boat','cultural','bajaj','other');

alter table public.destinations rename to destinations_legacy;
alter table public.service_providers rename to service_providers_legacy;

-- Compatibility view: existing Explore/Map/Planner keep reading `destinations`.
-- security_invoker=true makes it respect listings RLS (no privilege bypass).
create view public.destinations with (security_invoker = true) as
select l.id, l.slug, l.name, c.name as city, l.category_id, l.summary as description,
  l.lat, l.lng, a.fee_domestic_min as entry_fee_min, a.fee_domestic_max as entry_fee_max,
  l.currency, a.opening_hours, a.visit_minutes, a.safety_notes, a.accessibility, a.local_tips,
  (select i.url from public.listing_images i where i.listing_id=l.id and i.status='approved' order by i.sort limit 1) as image_url,
  a.interests, (l.verification_status='verified') as is_verified, l.last_verified_at, l.is_active
from public.listings l
join public.cities c on c.id=l.city_id
left join public.attraction_details a on a.listing_id=l.id
where l.kind='attraction';
