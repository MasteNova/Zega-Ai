-- Phase 2: unified listings + subtype details + media + translations + search
create extension if not exists pg_trgm;

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id),
  kind text not null check (kind in ('attraction','business','essential')),
  category_id text,
  slug text not null,
  name text not null,
  summary text,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  price_min numeric check (price_min >= 0),
  price_max numeric check (price_max >= 0),
  price_unit text not null default 'unknown' check (price_unit in ('per_night','per_meal','per_person','entry','per_trip','free','unknown')),
  currency text not null default 'ETB',
  phone text,
  whatsapp text,
  external_links jsonb not null default '{}',
  publication_status text not null default 'draft' check (publication_status in ('draft','published','hidden')),
  operational_status text not null default 'unknown' check (operational_status in ('open','newly_opened','under_construction','temporarily_closed','closed','unknown')),
  opened_on date,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified','rejected')),
  last_verified_at timestamptz,
  verified_by uuid,
  is_active boolean not null default true,
  search_tsv tsvector generated always as (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(summary,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city_id, slug),
  foreign key (kind, category_id) references public.listing_categories(kind, id)
);
create index listings_city_kind_idx on public.listings (city_id, kind, publication_status, is_active);
create index listings_search_idx on public.listings using gin (search_tsv);
create index listings_name_trgm_idx on public.listings using gin (name gin_trgm_ops);
create index listings_geo_idx on public.listings (lat, lng);

create table public.attraction_details (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  visit_minutes int not null default 60,
  fee_domestic_min numeric, fee_domestic_max numeric,
  fee_international_min numeric, fee_international_max numeric,
  fee_notes text, opening_hours text, safety_notes text, accessibility text, local_tips text,
  guide_required boolean not null default false,
  interests text[] not null default '{}'
);
create table public.hotel_details (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  amenities text[] not null default '{}',
  check_in text, check_out text, room_count int, price_note text
);
create table public.restaurant_details (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  cuisines text[] not null default '{}',
  dietary_tags text[] not null default '{}',
  meal_price_min numeric, meal_price_max numeric,
  opening_hours text, signature_note text
);
create table public.essential_details (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  service_type text not null check (service_type in ('atm','bank','pharmacy','clinic','hospital','sim','police','tourist_police','other')),
  is_24h boolean not null default false, notes text
);
create table public.guide_details (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  languages text[] not null default '{}',
  license_no text, service_areas text, experience_years int
);

create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  name_en text not null, name_am text, name_gamo text,
  description text, ingredients text,
  dietary_tags text[] not null default '{}',
  typical_price_min numeric, typical_price_max numeric,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','verified')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.restaurant_dishes (
  restaurant_id uuid references public.listings(id) on delete cascade,
  dish_id uuid references public.dishes(id) on delete cascade,
  primary key (restaurant_id, dish_id)
);

create table public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  url text not null, alt text,
  source text not null default 'admin' check (source in ('admin','owner','visitor')),
  status text not null default 'approved' check (status in ('pending','approved','rejected')),
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.listing_translations (
  listing_id uuid not null references public.listings(id) on delete cascade,
  lang text not null check (lang in ('am')),
  name text, summary text, description text,
  status text not null default 'machine_draft' check (status in ('machine_draft','human_verified')),
  verified_by uuid,
  updated_at timestamptz not null default now(),
  primary key (listing_id, lang)
);

create or replace function public.haversine_km(a_lat float8,a_lng float8,b_lat float8,b_lng float8)
returns float8 language sql immutable as $$
  select 6371*2*asin(sqrt(power(sin(radians((b_lat-a_lat)/2)),2)
    + cos(radians(a_lat))*cos(radians(b_lat))*power(sin(radians((b_lng-a_lng)/2)),2)));
$$;

create or replace function public.search_listings(
  p_city uuid default null, p_query text default '', p_kind text default null,
  p_category text default null, p_price_max numeric default null,
  p_near_lat float8 default null, p_near_lng float8 default null, p_radius_km float8 default null
) returns setof public.listings language sql stable as $$
  select l.* from public.listings l
  where l.publication_status='published' and l.is_active
    and (p_city is null or l.city_id=p_city)
    and (p_kind is null or l.kind=p_kind)
    and (p_category is null or l.category_id=p_category)
    and (p_price_max is null or coalesce(l.price_max,l.price_min,0) <= p_price_max)
    and (coalesce(p_query,'')='' or l.search_tsv @@ plainto_tsquery('simple',p_query) or l.name ilike '%'||p_query||'%')
    and (p_near_lat is null or p_near_lng is null or p_radius_km is null
         or public.haversine_km(p_near_lat,p_near_lng,l.lat,l.lng) <= p_radius_km)
  order by ts_rank(l.search_tsv, plainto_tsquery('simple', coalesce(nullif(p_query,''),''))) desc, l.name
  limit 50;
$$;
grant execute on function public.search_listings to anon, authenticated;

create trigger t_listings_updated before update on public.listings for each row execute function public.set_updated_at();
create trigger t_cities_updated before update on public.cities for each row execute function public.set_updated_at();
create trigger audit_listings after insert or update or delete on public.listings for each row execute function public.audit_changes();
create trigger audit_dishes after insert or update or delete on public.dishes for each row execute function public.audit_changes();

alter table public.listings enable row level security;
alter table public.attraction_details enable row level security;
alter table public.hotel_details enable row level security;
alter table public.restaurant_details enable row level security;
alter table public.essential_details enable row level security;
alter table public.guide_details enable row level security;
alter table public.dishes enable row level security;
alter table public.restaurant_dishes enable row level security;
alter table public.listing_images enable row level security;
alter table public.listing_translations enable row level security;

create policy listings_read on public.listings for select
  using ((publication_status='published' and is_active) or public.is_staff());
create policy listings_admin on public.listings for all using (public.is_admin()) with check (public.is_admin());

-- detail tables: readable when parent listing is public; admin writes
create policy ad_read on public.attraction_details for select using (exists (select 1 from public.listings l where l.id=listing_id and ((l.publication_status='published' and l.is_active) or public.is_staff())));
create policy ad_admin on public.attraction_details for all using (public.is_admin()) with check (public.is_admin());
create policy hd_read on public.hotel_details for select using (exists (select 1 from public.listings l where l.id=listing_id and ((l.publication_status='published' and l.is_active) or public.is_staff())));
create policy hd_admin on public.hotel_details for all using (public.is_admin()) with check (public.is_admin());
create policy rd_read on public.restaurant_details for select using (exists (select 1 from public.listings l where l.id=listing_id and ((l.publication_status='published' and l.is_active) or public.is_staff())));
create policy rd_admin on public.restaurant_details for all using (public.is_admin()) with check (public.is_admin());
create policy ed_read on public.essential_details for select using (exists (select 1 from public.listings l where l.id=listing_id and ((l.publication_status='published' and l.is_active) or public.is_staff())));
create policy ed_admin on public.essential_details for all using (public.is_admin()) with check (public.is_admin());
create policy gd_read on public.guide_details for select using (exists (select 1 from public.listings l where l.id=listing_id and ((l.publication_status='published' and l.is_active) or public.is_staff())));
create policy gd_admin on public.guide_details for all using (public.is_admin()) with check (public.is_admin());

create policy dishes_read on public.dishes for select using (is_active or public.is_admin());
create policy dishes_admin on public.dishes for all using (public.is_admin()) with check (public.is_admin());
create policy rdish_read on public.restaurant_dishes for select using (true);
create policy rdish_admin on public.restaurant_dishes for all using (public.is_admin()) with check (public.is_admin());

create policy images_read on public.listing_images for select using (status='approved' or public.is_staff());
create policy images_admin on public.listing_images for all using (public.is_admin()) with check (public.is_admin());
create policy trans_read on public.listing_translations for select using (status='human_verified' or public.is_admin());
create policy trans_admin on public.listing_translations for all using (public.is_admin()) with check (public.is_admin());
