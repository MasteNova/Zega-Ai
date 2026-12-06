-- Batch 2: supplied web-sourced pins and emergency contact candidates.
-- Pins do not imply verification; emergency contacts remain hidden until tested.
begin;

do $$
declare
  v_city uuid;
begin
  select id into v_city from public.cities where slug = 'arba-minch';
  if v_city is null then raise exception 'arba-minch city missing'; end if;

  update public.listings l set
    lat = v.lat,
    lng = v.lng,
    publication_status = 'published',
    verification_status = 'unverified',
    last_verified_at = null,
    external_links = coalesce(l.external_links, '{}'::jsonb) || jsonb_build_object(
      'google_maps_url',
      'https://www.google.com/maps/search/?api=1&query=' || replace(v.name, ' ', '+') || '+Arba+Minch'
    )
  from (values
    ('haile-resort-arba-minch','Haile Resort Arba Minch',6.0132053,37.5571628),
    ('paradise-lodge-arba-minch','Paradise Lodge Arba Minch',6.0094800,37.5553900),
    ('soma-lodge','Soma Lodge',5.9991909,37.5482789),
    ('bekele-mola-hotel','Bekele Mola Hotel',6.0050260,37.5512512),
    ('jinka-resort-arba-minch','Jinka Resort - Arbaminch',6.0224053,37.5517242),
    ('kuriftu-resort-spa-arba-minch','Kuriftu Resort & Spa Arba Minch',6.0205630,37.5614370),
    ('mamush-mamy-fresh-fish','Mamush & Mamy Fresh Fish',6.0347120,37.5531090),
    ('dashen-bank-arba-minch','Dashen Bank',6.0334928,37.5571972),
    ('arba-minch-general-hospital','Arba Minch General Hospital',6.0282220,37.5522500),
    ('arba-minch-city-police','Arba Minch City Police Station',6.0389048,37.5560451)
  ) as v(slug, name, lat, lng)
  where l.city_id = v_city and l.kind in ('business','essential')
    and (l.slug = v.slug or lower(l.name) = lower(v.name));

  update public.listings
  set phone = '+251911985962'
  where city_id = v_city and kind = 'essential'
    and (slug = 'arba-minch-general-hospital'
      or lower(name) = lower('Arba Minch General Hospital'));

  update public.listings
  set summary = 'Resort listed as operating and open 24 hours on Google/booking sites, but OpenStreetMap carries a stale "under construction" note. Confirm operating status on-site. Rates and amenities require confirmation.'
  where city_id = v_city and kind = 'business'
    and (slug = 'jinka-resort-arba-minch'
      or lower(name) = lower('Jinka Resort - Arbaminch'));

  update public.emergency_contacts
  set label = 'Limat Police', org = 'Limat Police Station'
  where city_id = v_city and phone = '+251916341783';

  insert into public.emergency_contacts (city_id, kind, label, org, phone, verification_status)
  select v_city, v.kind, v.label, v.org, v.phone, 'unverified'
  from (values
    ('police','Shecha Police','Shecha Police Station','+251910532089'),
    ('police','Sikela Police','Sikela Police Station','+251931530138'),
    ('police','Nech Sar Police','Nech Sar Police Station','+251925547971'),
    ('police','National Police (991)','Ethiopia Federal Police','991'),
    ('ambulance','National Ambulance (907)','Emergency Medical Services','907'),
    ('fire','Fire Brigade (939)','Fire & Emergency Service','939'),
    ('ambulance','Arba Minch General Hospital Ambulance','Arba Minch General Hospital','+251916270018'),
    ('hospital','Arba Minch General Hospital (main)','Arba Minch General Hospital','+251911985962'),
    ('hospital','Arba Minch General Hospital (alt line)','Arba Minch General Hospital','+251926909011'),
    ('ambulance','Dilfana Hospital Ambulance','Dilfana Primary Hospital','+251913440733'),
    ('hospital','Dilfana Hospital (main)','Dilfana Primary Hospital','+251911044826'),
    ('hospital','Shecha Health Center','Shecha Health Center','+251924699425'),
    ('other','Arba Minch Municipality','Arba Minch Municipality','+251910672931'),
    ('other','Arba Minch Airport','Arba Minch Airport (AMH)','+251911522706'),
    ('police','Limat Police','Limat Police Station','+251916341783')
  ) as v(kind, label, org, phone)
  where not exists (
    select 1 from public.emergency_contacts e
    where e.city_id = v_city and e.phone = v.phone
  );

  drop view if exists public.stale_listings;
  create view public.stale_listings with (security_invoker = true) as
    select id, name, verification_status, last_verified_at, publication_status
    from public.listings
    where is_active and (
      publication_status = 'draft'
      or (publication_status = 'published'
        and (verification_status <> 'verified' or last_verified_at is null
          or last_verified_at < now() - interval '180 days'))
    );
  grant select on public.stale_listings to authenticated, service_role;
end $$;

commit;
