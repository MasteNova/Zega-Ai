-- Reviews, reports, owner claims, ownership grants, change requests
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  rating int not null check (rating between 1 and 5),
  body text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  device_id text not null,
  report_type text not null check (report_type in ('outdated_price','wrong_location','closed','other')),
  note text,
  status text not null default 'pending' check (status in ('pending','resolved','dismissed')),
  created_at timestamptz not null default now()
);
create table public.listing_claims (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  business_role text, contact_phone text, evidence text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid, created_at timestamptz not null default now()
);
create table public.listing_owners (
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  granted_by uuid, created_at timestamptz not null default now(),
  primary key (listing_id, user_id)
);
create table public.listing_change_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  submitted_by uuid not null references auth.users(id),
  diff jsonb not null default '{}',
  status text not null default 'pending' check (status in ('pending','applied','rejected')),
  reviewed_by uuid, review_note text, applied_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;
alter table public.reports enable row level security;
alter table public.listing_claims enable row level security;
alter table public.listing_owners enable row level security;
alter table public.listing_change_requests enable row level security;

create policy reviews_read on public.reviews for select using (status='approved' or user_id=auth.uid() or public.is_staff());
create policy reviews_insert on public.reviews for insert with check (
  user_id=auth.uid() and status='pending'
  and (select count(*) from public.reviews r where r.user_id=auth.uid() and r.created_at>now()-interval '1 hour') < 5);
create policy reviews_staff on public.reviews for update using (public.is_staff()) with check (public.is_staff());

create policy reports_insert on public.reports for insert with check (
  status='pending' and length(device_id)>=8
  and (select count(*) from public.reports r where r.device_id=device_id and r.created_at>now()-interval '1 hour') < 10);
create policy reports_staff_read on public.reports for select using (public.is_staff());
create policy reports_staff_update on public.reports for update using (public.is_staff()) with check (public.is_staff());

create policy claims_insert on public.listing_claims for insert with check (
  user_id=auth.uid() and status='pending'
  and (select count(*) from public.listing_claims c where c.user_id=auth.uid() and c.created_at>now()-interval '24 hours') < 5);
create policy claims_read on public.listing_claims for select using (user_id=auth.uid() or public.is_staff());
create policy claims_staff on public.listing_claims for update using (public.is_staff()) with check (public.is_staff());

create policy owners_read on public.listing_owners for select using (user_id=auth.uid() or public.is_staff());
create policy owners_admin on public.listing_owners for all using (public.is_admin()) with check (public.is_admin());

create policy changes_insert on public.listing_change_requests for insert with check (
  submitted_by=auth.uid() and status='pending'
  and exists (select 1 from public.listing_owners o where o.listing_id=listing_id and o.user_id=auth.uid()));
create policy changes_read on public.listing_change_requests for select using (submitted_by=auth.uid() or public.is_staff());
create policy changes_staff on public.listing_change_requests for update using (public.is_staff()) with check (public.is_staff());

-- admin approve/reject claim -> grants ownership
create or replace function public.review_claim(p_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path=public as $$
declare cl public.listing_claims%rowtype;
begin
  if not public.is_admin() then raise exception 'not_authorized'; end if;
  select * into cl from listing_claims where id=p_id;
  if not found then raise exception 'not_found'; end if;
  update listing_claims set status=case when p_approve then 'approved' else 'rejected' end, reviewed_by=auth.uid() where id=p_id;
  if p_approve then
    insert into listing_owners (listing_id,user_id,granted_by) values (cl.listing_id,cl.user_id,auth.uid())
    on conflict (listing_id,user_id) do nothing;
  end if;
  insert into admin_audit_logs (actor,action,table_name,record_id,detail)
  values (auth.uid(),'CLAIM_'||upper(case when p_approve then 'approved' else 'rejected' end),'listing_claims',p_id::text,to_jsonb(cl));
end $$;
grant execute on function public.review_claim(uuid,boolean) to authenticated;

-- admin applies an owner change request through a strict whitelist; resets verification to pending
create or replace function public.apply_change_request(p_id uuid, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path=public as $$
declare cr public.listing_change_requests%rowtype; d jsonb;
begin
  if not public.is_admin() then raise exception 'not_authorized'; end if;
  select * into cr from listing_change_requests where id=p_id and status='pending';
  if not found then raise exception 'not_found_or_processed'; end if;
  if p_approve then
    d := cr.diff;
    update listings set
      name=coalesce(d->>'name',name),
      summary=coalesce(d->>'summary',summary),
      phone=coalesce(d->>'phone',phone),
      whatsapp=coalesce(d->>'whatsapp',whatsapp),
      price_min=coalesce((d->>'price_min')::numeric,price_min),
      price_max=coalesce((d->>'price_max')::numeric,price_max),
      price_unit=coalesce(d->>'price_unit',price_unit),
      external_links=coalesce(d->'external_links',external_links),
      verification_status='pending',
      updated_at=now()
    where id=cr.listing_id;
    update listing_change_requests set status='applied', reviewed_by=auth.uid(), review_note=p_note, applied_at=now() where id=p_id;
  else
    update listing_change_requests set status='rejected', reviewed_by=auth.uid(), review_note=p_note where id=p_id;
  end if;
  insert into admin_audit_logs (actor,action,table_name,record_id,detail)
  values (auth.uid(),'CHANGE_'||upper(case when p_approve then 'applied' else 'rejected' end),'listing_change_requests',p_id::text,cr.diff);
end $$;
grant execute on function public.apply_change_request(uuid,boolean,text) to authenticated;
