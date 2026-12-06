-- Saved places, verified emergency contacts, SOS live-location trail
create table public.saved_places (
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create table public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id),
  kind text not null check (kind in ('police','ambulance','fire','hospital','tourist_police','other')),
  label text not null, org text, phone text not null,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','verified')),
  last_verified_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.sos_location_updates (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.sos_alerts(id) on delete cascade,
  lat double precision not null, lng double precision not null, accuracy_m double precision,
  created_at timestamptz not null default now()
);
alter table public.sos_alerts add column if not exists is_test boolean not null default false;

alter table public.saved_places enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.sos_location_updates enable row level security;

create policy saves_owner on public.saved_places for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy contacts_read on public.emergency_contacts for select using ((verification_status='verified' and is_active) or public.is_admin());
create policy contacts_admin on public.emergency_contacts for all using (public.is_admin()) with check (public.is_admin());
create policy sosloc_staff on public.sos_location_updates for select using (public.is_staff());

-- token-authorized, throttled live location append (only while alert is active)
create or replace function public.append_sos_location(p_id uuid, p_token text, p_lat float8, p_lng float8, p_acc float8)
returns void language plpgsql security definer set search_path=public as $$
declare a public.sos_alerts%rowtype; last_ts timestamptz;
begin
  select * into a from sos_alerts where id=p_id and access_token=p_token;
  if not found then raise exception 'not_found'; end if;
  if a.status <> 'active' then return; end if;
  select max(created_at) into last_ts from sos_location_updates where alert_id=p_id;
  if last_ts is not null and last_ts > now() - interval '20 seconds' then return; end if;
  insert into sos_location_updates (alert_id,lat,lng,accuracy_m) values (p_id,p_lat,p_lng,p_acc);
end $$;
grant execute on function public.append_sos_location(uuid,text,float8,float8,float8) to anon, authenticated;
