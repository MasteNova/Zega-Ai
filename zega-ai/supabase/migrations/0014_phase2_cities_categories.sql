-- Phase 2: multi-city + unified category system
create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  region text,
  country text not null default 'Ethiopia',
  center_lat double precision,
  center_lng double precision,
  tagline text,
  hero_image text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listing_categories (
  kind text not null check (kind in ('attraction','business','essential')),
  id text not null,
  name_en text not null,
  name_am text,
  icon text,
  sort int not null default 0,
  primary key (kind, id)
);

insert into public.cities (slug, name, region, center_lat, center_lng, tagline)
values ('arba-minch','Arba Minch','South Ethiopia',6.02,37.55,'Land of forty springs')
on conflict (slug) do nothing;

-- attraction categories mirror legacy destination_categories so the compat view stays valid
insert into public.listing_categories (kind,id,name_en,icon,sort) values
 ('attraction','nature','Nature','trees',1),('attraction','wildlife','Wildlife','bird',2),
 ('attraction','water','Lakes & Water','waves',3),('attraction','culture','Culture','landmark',4),
 ('attraction','market','Markets','store',5),('attraction','viewpoint','Viewpoints','mountain',6),
 ('attraction','food','Food','utensils',7),('attraction','hotel','Hotels','bed',8)
on conflict (kind,id) do nothing;

insert into public.listing_categories (kind,id,name_en,icon,sort) values
 ('business','hotel','Hotels','bed',1),('business','lodge','Lodges','home',2),
 ('business','resort','Resorts','palmtree',3),('business','restaurant','Restaurants','utensils',4),
 ('business','juice','Juice Houses','cup-soda',5),('business','cafe','Cafés','coffee',6),
 ('business','guide','Tour Guides','user',7),('business','boat','Boat Operators','ship',8),
 ('business','cultural','Cultural Experiences','landmark',9),('business','transport','Transport','car',10),
 ('business','other','Other Services','store',11),
 ('essential','atm','ATMs','credit-card',1),('essential','bank','Banks','landmark',2),
 ('essential','pharmacy','Pharmacies','pill',3),('essential','clinic','Clinics','stethoscope',4),
 ('essential','hospital','Hospitals','hospital',5),('essential','sim','SIM Shops','sim-card',6),
 ('essential','police','Police','shield',7),('essential','tourist_police','Tourist Police','shield-check',8)
on conflict (kind,id) do nothing;

alter table public.cities enable row level security;
alter table public.listing_categories enable row level security;
create policy cities_read on public.cities for select using (is_active or public.is_admin());
create policy cities_admin on public.cities for all using (public.is_admin()) with check (public.is_admin());
create policy lcat_read on public.listing_categories for select using (true);
create policy lcat_admin on public.listing_categories for all using (public.is_admin()) with check (public.is_admin());
