-- Phase 2 starting dataset for Arba Minch (Google Maps & web reference data).
-- Per Zega honesty rules, all map/web-sourced entries remain verification_status = 'unverified'
-- until confirmed by phone call, on-site visit, or direct owner statement.

do $$
declare
  v_city uuid;
  v_id uuid;
begin
  select id into v_city from public.cities where slug = 'arba-minch' limit 1;
  if v_city is null then raise exception 'arba-minch city missing'; end if;

  -- 1) Update existing hotels with map-sourced phones & exclude permanently closed Emerald Resort
  update public.listings set phone = '+251974292929', summary = 'Full-service hilltop resort overlooking the Rift Valley and Lakes Abaya & Chamo. Rates require phone confirmation.'
  where city_id = v_city and name ilike 'Haile Resort%';

  update public.listings set phone = '+251905777744', summary = 'Relaxed lodge with traditional huts, restaurant/bar, outdoor pool, and spa. Rates require phone confirmation.'
  where city_id = v_city and name ilike 'Paradise Lodge%';

  insert into public.hotel_details (listing_id, amenities, price_note)
  select id, array['restaurant','pool','spa'], 'Amenities from Google Maps (2026-12-05, unverified); confirm Wi-Fi/AC/rates by phone.'
  from public.listings where city_id = v_city and name ilike 'Paradise Lodge%'
  on conflict (listing_id) do update set amenities = excluded.amenities, price_note = excluded.price_note;

  update public.listings set phone = '+251468810046', summary = 'Long-standing hotel property in Arba Minch. Rates and amenities require phone confirmation.'
  where city_id = v_city and name ilike 'Bekele Mola Hotel%';

  update public.listings set operational_status = 'closed', is_active = false, publication_status = 'hidden'
  where city_id = v_city and name ilike 'Emerald Resort%';

  -- 2) Insert new Hotels / Lodges / Resorts (unverified)
  insert into public.listings (city_id, kind, category_id, slug, name, summary, lat, lng, price_unit, publication_status, operational_status, verification_status, is_active)
  values
    (v_city, 'business', 'lodge', 'soma-lodge', 'Soma Lodge',
     'Located along Bekele Molla Road in the Fecha area of Arba Minch. Rates and amenities require on-site confirmation.',
     6.0210, 37.5540, 'per_night', 'published', 'open', 'unverified', true),
    (v_city, 'business', 'resort', 'jinka-resort-arbaminch', 'Jinka Resort - Arbaminch',
     'Resort hotel listed as open 24 hours in Arba Minch. Room rates and policies require direct confirmation.',
     6.0240, 37.5560, 'per_night', 'published', 'open', 'unverified', true),
    (v_city, 'business', 'resort', 'kuriftu-resort-spa-arba-minch', 'Kuriftu Resort & Spa Arba Minch',
     'Resort and spa property in Arba Minch (ኩሪፍቱ ሪዞርትና ስፓ አርባ ምንጭ). Rates and amenities require phone confirmation.',
     6.0190, 37.5620, 'per_night', 'published', 'open', 'unverified', true)
  on conflict (city_id, slug) do update set
    summary = excluded.summary,
    publication_status = excluded.publication_status,
    operational_status = excluded.operational_status,
    is_active = excluded.is_active;

  update public.listings set phone = '+251905993399' where city_id = v_city and slug = 'jinka-resort-arbaminch';
  update public.listings set phone = '+251999222211' where city_id = v_city and slug = 'kuriftu-resort-spa-arba-minch';

  -- 3) Insert Restaurants for Gebeta (unverified)
  insert into public.listings (city_id, kind, category_id, slug, name, summary, lat, lng, price_unit, phone, publication_status, operational_status, verification_status, is_active)
  values
    (v_city, 'business', 'restaurant', 'mamush-mamy-fresh-fish', 'Mamush & Mamy Fresh Fish',
     'Local fresh fish dining spot in Arba Minch. Listed hours: Mon–Sun 6:30 AM – 7:00 PM. Menu prices require on-site confirmation.',
     6.0225, 37.5585, 'per_meal', null, 'published', 'open', 'unverified', true),
    (v_city, 'business', 'restaurant', 'akkoo-conspagna-arba-minch', 'Akkoo Conspagna - Arba Minch',
     'Ethiopian restaurant listed as open 24 hours in Arba Minch. Menu prices and dietary options require phone confirmation.',
     6.0260, 37.5530, 'per_meal', '+251912986981', 'published', 'open', 'unverified', true)
  on conflict (city_id, slug) do update set
    summary = excluded.summary,
    phone = excluded.phone,
    publication_status = excluded.publication_status,
    is_active = excluded.is_active;

  insert into public.restaurant_details (listing_id, cuisines, opening_hours, signature_note)
  select id, array['Ethiopian','Fresh Fish'], 'Mon–Sun 6:30 AM – 7:00 PM (unverified)', 'Lake fish spot; confirm whole vs. fillet & fasting options on-site.'
  from public.listings where city_id = v_city and slug = 'mamush-mamy-fresh-fish'
  on conflict (listing_id) do update set opening_hours = excluded.opening_hours, signature_note = excluded.signature_note;

  insert into public.restaurant_details (listing_id, cuisines, opening_hours, signature_note)
  select id, array['Ethiopian'], 'Mon–Sun Open 24 hours (unverified)', 'Confirm menu items and fasting/vegetarian availability by phone.'
  from public.listings where city_id = v_city and slug = 'akkoo-conspagna-arba-minch'
  on conflict (listing_id) do update set opening_hours = excluded.opening_hours, signature_note = excluded.signature_note;

  -- 4) Insert Tour Guide Association (unverified)
  insert into public.listings (city_id, kind, category_id, slug, name, summary, lat, lng, price_unit, phone, publication_status, operational_status, verification_status, is_active)
  values
    (v_city, 'business', 'guide', 'arba-minch-tour-travel-assoc', 'Arba Minch Tour and Travel Association',
     'Local tour and travel association listed open 24 hours. Guide languages, licenses, and rates require direct outreach.',
     6.0230, 37.5550, 'per_trip', '+251907076778', 'published', 'open', 'unverified', true)
  on conflict (city_id, slug) do update set phone = excluded.phone, summary = excluded.summary;

  -- 5) Insert Essential Services (unverified)
  insert into public.listings (city_id, kind, category_id, slug, name, summary, lat, lng, price_unit, phone, publication_status, operational_status, verification_status, is_active)
  values
    (v_city, 'essential', 'bank', 'dashen-bank-arba-minch', 'Dashen Bank (Arba Minch)',
     'Bank & ATM location in Arba Minch. Visa/Mastercard ATM acceptance, forex, and hours require branch confirmation.',
     6.0290, 37.5515, 'free', null, 'published', 'open', 'unverified', true),
    (v_city, 'essential', 'sim', 'arba-minch-telecommunication', 'Arba Minch Telecommunication',
     'Telecom & SIM service center in Arba Minch. Hours and passport/ID SIM requirements require direct confirmation.',
     6.0280, 37.5525, 'free', '+251930528318', 'published', 'open', 'unverified', true),
    (v_city, 'essential', 'hospital', 'arba-minch-general-hospital', 'Arba Minch General Hospital',
     'Government hospital listed open 24 hours in Arba Minch. Direct switchboard/emergency phone requires local verification.',
     6.0175, 37.5505, 'free', null, 'published', 'open', 'unverified', true),
    (v_city, 'essential', 'police', 'arba-minch-city-police-station', 'Arba Minch City Police Station',
     'City police station in Arba Minch. Call verification required before treating as a confirmed emergency line.',
     6.0270, 37.5510, 'free', '+251916341783', 'published', 'open', 'unverified', true)
  on conflict (city_id, slug) do update set
    summary = excluded.summary,
    phone = excluded.phone,
    publication_status = excluded.publication_status,
    is_active = excluded.is_active;

  for v_id in select id from public.listings where city_id = v_city and kind = 'essential' loop
    insert into public.essential_details (listing_id, service_type, is_24h, notes)
    select id,
      case category_id
        when 'bank' then 'bank'
        when 'sim' then 'sim'
        when 'hospital' then 'hospital'
        when 'police' then 'police'
        else 'other'
      end,
      (slug = 'arba-minch-general-hospital'),
      'Unverified Google Maps listing (2026-12-05). Confirm hours and services locally.'
    from public.listings where id = v_id
    on conflict (listing_id) do update set service_type = excluded.service_type, is_24h = excluded.is_24h, notes = excluded.notes;
  end loop;

  -- 6) Insert Traditional Gamo Dishes for Gebeta (unverified, pending native Gamo speaker review)
  if not exists (select 1 from public.dishes where name_en = 'Kocho (Enset Bread)') then
    insert into public.dishes (name_en, description, ingredients, dietary_tags, verification_status, is_active)
    values (
      'Kocho (Enset Bread)',
      'Fermented bread-like staple prepared from scraped and pulverized enset ("false banana") pulp and corm; typically served alongside stews, greens, or cheese. Gamo term and local price pending native verification.',
      'Fermented enset (false banana) pulp and corm',
      array['traditional','vegetarian'],
      'unverified',
      true
    );
  end if;

  if not exists (select 1 from public.dishes where name_en = 'Kurkufa & Qotso') then
    insert into public.dishes (name_en, description, ingredients, dietary_tags, verification_status, is_active)
    values (
      'Kurkufa & Qotso',
      'Traditional southern enset- and grain-based highland dishes. Native Gamo spelling, preparation details, and typical ETB price range pending verification with local Gamo cooks.',
      'Enset / highland grains and greens',
      array['traditional'],
      'unverified',
      true
    );
  end if;
end $$;
