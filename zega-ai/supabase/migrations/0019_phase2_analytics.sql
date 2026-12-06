-- First-party anonymous analytics
create table public.analytics_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('listing_view','search','whatsapp_click','call_click','directions_click','itinerary_generate','buddy_query','save')),
  listing_id uuid,
  city_id uuid,
  session_id text not null,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index analytics_type_idx on public.analytics_events (event_type, created_at desc);

create or replace function public.analytics_rate() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if not public.check_rate_limit('an:'||new.session_id, 120, 60) then raise exception 'rate_limited'; end if;
  return new;
end $$;
create trigger analytics_rate before insert on public.analytics_events for each row execute function public.analytics_rate();

alter table public.analytics_events enable row level security;
create policy analytics_insert on public.analytics_events for insert with check (length(session_id)>=8);
create policy analytics_admin on public.analytics_events for select using (public.is_admin());

create view public.analytics_daily with (security_invoker=true) as
  select date_trunc('day',created_at)::date as day, event_type, count(*) as n
  from public.analytics_events group by 1,2 order by 1 desc;

create view public.top_listings with (security_invoker=true) as
  select l.id, l.name,
    count(*) filter (where e.event_type='listing_view') as views,
    count(*) filter (where e.event_type='whatsapp_click') as whatsapp,
    count(*) filter (where e.event_type='call_click') as calls
  from public.listings l left join public.analytics_events e on e.listing_id=l.id
  group by l.id,l.name order by views desc;

create view public.stale_listings with (security_invoker=true) as
  select id,name,verification_status,last_verified_at from public.listings
  where is_active and publication_status='published'
    and (verification_status<>'verified' or last_verified_at is null or last_verified_at < now()-interval '180 days');

create or replace function public.owner_listing_stats(p_listing uuid)
returns json language plpgsql security definer set search_path=public as $$
begin
  if not (public.is_admin() or exists (select 1 from listing_owners where listing_id=p_listing and user_id=auth.uid()))
    then raise exception 'not_authorized'; end if;
  return (select json_build_object(
    'views', count(*) filter (where event_type='listing_view'),
    'whatsapp', count(*) filter (where event_type='whatsapp_click'),
    'calls', count(*) filter (where event_type='call_click'))
    from analytics_events where listing_id=p_listing);
end $$;
grant execute on function public.owner_listing_stats(uuid) to authenticated;
