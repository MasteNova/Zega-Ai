-- Batch 1: Arba Minch directory data. All entries remain unverified.
-- Listings without a supplied pin stay as drafts at the city-center placeholder.
begin;

do $$
declare
  v_city uuid;
begin
  select id into v_city from public.cities where slug = 'arba-minch';
  if v_city is null then raise exception 'arba-minch city missing'; end if;

  -- Existing legacy attractions are updated in the unified listings tables.
  update public.listings set
    summary = 'National park of Rift Valley plains and lakes around Arba Minch; known for zebras, gazelles, birdlife and crocodiles. Reported hours Mon–Sat 07:00–18:00; a Sunday closure is reported by Google — verify at the gate.',
    operational_status = 'open',
    verification_status = 'unverified',
    last_verified_at = null
  where city_id = v_city and slug = 'nech-sar-national-park';

  update public.attraction_details a set
    opening_hours = 'Mon–Sat 07:00–18:00 (Sunday closure reported — verify)',
    fee_notes = 'Domestic/resident vs foreign visitor rates plus vehicle and scout/guide fees are reported; exact amounts must be confirmed at the park office.'
  where a.listing_id in (
    select id from public.listings where city_id = v_city and slug = 'nech-sar-national-park'
  );

  update public.listings set
    operational_status = 'temporarily_closed',
    verification_status = 'unverified',
    last_verified_at = null,
    summary = 'Natural spring area that gives Arba Minch its name. Google lists the 40 Springs Entrance Gate as temporarily closed — confirm access on-site before visiting.'
  where city_id = v_city and slug = 'forty-springs';

  update public.listings set
    phone = '+251916854776',
    verification_status = 'unverified',
    last_verified_at = null,
    summary = 'Crocodile conservation ranch in Arba Minch. Opening hours, entry fees and safety rules require direct confirmation.'
  where city_id = v_city and slug = 'crocodile-ranch';

  update public.listings set
    phone = '+251911700337',
    verification_status = 'unverified',
    last_verified_at = null,
    summary = 'Highland village in the Chencha/Dorze area known for traditional bamboo houses, weaving and highland culture. Community entry and guide fees require confirmation.'
  where city_id = v_city and slug = 'dorze-village';

  update public.listings set
    verification_status = 'unverified',
    last_verified_at = null,
    summary = 'Crocodile-viewing area on Lake Chamo, reached by boat. Access pricing, hours and wildlife safety notes require direct confirmation.'
  where city_id = v_city and slug = 'crocodile-market';

  update public.listings set
    price_min = 800,
    price_max = 800,
    price_unit = 'per_trip',
    verification_status = 'unverified',
    last_verified_at = null,
    summary = 'Boat outings on Lake Chamo toward the Crocodile Market. Web reference: ~800 ETB per covered boat (up to ~6 people) plus ~250–300 ETB guide/ranger for ~2-hour trips. Confirm at the landing.'
  where city_id = v_city and slug = 'lake-chamo-boat-safari';

  update public.attraction_details a set
    fee_notes = '~800 ETB per covered boat (~6 pax) + ~250–300 ETB guide/ranger; ~2 hours. Web unverified; life jackets and operator contacts to confirm.'
  where a.listing_id in (
    select id from public.listings where city_id = v_city and slug = 'lake-chamo-boat-safari'
  );

  update public.transport_routes set
    fare_min = 800,
    fare_max = 800,
    conditions = 'Per covered boat (~6 pax). Guide/ranger ~250–300 ETB extra. ~2 hours. Web unverified.',
    source = 'web_unverified',
    confidence = 'unverified',
    is_verified = false,
    last_verified_at = null
  where origin = 'Lake Chamo landing'
    and destination = 'Crocodile Market shore'
    and vehicle_type = 'boat';

  -- Reuse the Phase 2 listings when present; the name check also avoids
  -- duplicating hotels already imported from the legacy provider catalog.
  insert into public.listings
    (city_id, kind, category_id, slug, name, summary, lat, lng, phone, price_unit,
     publication_status, operational_status, verification_status, last_verified_at, is_active)
  select v_city, v.kind, v.category_id, v.slug, v.name, v.summary,
         c.center_lat, c.center_lng, v.phone, v.price_unit,
         'draft', v.operational_status, 'unverified', null, true
  from (values
    ('business','hotel','haile-resort-arba-minch','Haile Resort Arba Minch','Resort hotel overlooking the Rift Valley landscape with full-service resort facilities in town. Rates and check-in/out require phone confirmation.','+251974292929','per_night','open'),
    ('business','hotel','paradise-lodge-arba-minch','Paradise Lodge Arba Minch','Lodge with relaxed huts, restaurant/bar, outdoor pool and spa. Room rates and Wi-Fi/AC/hot-water specifics require confirmation.','+251905777744','per_night','open'),
    ('business','lodge','soma-lodge','Soma Lodge','Hotel along Bekele Molla Road in the Fecha area. No phone listed on Google; rates and amenities require an on-site visit.',null,'per_night','open'),
    ('business','hotel','bekele-mola-hotel','Bekele Mola Hotel','Long-standing hotel property in Arba Minch. Rates, amenities and check-in/out require phone confirmation.','+251468810046','per_night','open'),
    ('business','resort','jinka-resort-arba-minch','Jinka Resort - Arbaminch','Resort property listed as open 24 hours. Rates, amenities and check-in/out policies require confirmation.','+251905993399','per_night','open'),
    ('business','resort','kuriftu-resort-spa-arba-minch','Kuriftu Resort & Spa Arba Minch','Resort and spa property in Arba Minch. Rates, amenities and check-in/out require confirmation.','+251999222211','per_night','open'),
    ('business','restaurant','mamush-mamy-fresh-fish','Mamush & Mamy Fresh Fish','Local fresh-fish dining spot. Listed hours daily 06:30–19:00. No phone listed; menu, prices and fasting options require a visit.',null,'per_meal','open'),
    ('business','restaurant','akkoo-conspagna-arba-minch','Akkoo Conspagna - Arba Minch','Ethiopian restaurant listed as open 24 hours. Menu, meal prices and dietary/fasting options require confirmation.','+251912986981','per_meal','open'),
    ('business','guide','arba-minch-tour-travel-assoc','ARBA Minch Tour and Travel Association','Tour and travel association listed as open 24 hours. Guide names, languages, rates and licenses require direct outreach.','+251907076778','per_trip','open'),
    ('essential','bank','dashen-bank-arba-minch','Dashen Bank','Bank appearing in Arba Minch bank/ATM results. Visa/Mastercard ATM acceptance, forex, phone and hours require branch confirmation.',null,'unknown','open'),
    ('essential','sim','arba-minch-telecom','Arba Minch Telecommunication','Telecommunications service provider. SIM/ID requirements, hours and 24h status require confirmation.','+251930528318','unknown','open'),
    ('essential','hospital','arba-minch-general-hospital','Arba Minch General Hospital','Government hospital listed as open 24 hours. Emergency/switchboard phone not listed on Google — obtain and verify locally.',null,'unknown','open'),
    ('essential','police','arba-minch-city-police','Arba Minch City Police Station','City police station. Phone listed on Google; call-verify before treating as a confirmed emergency line.','+251916341783','unknown','open')
  ) as v(kind, category_id, slug, name, summary, phone, price_unit, operational_status)
  cross join public.cities c
  where c.id = v_city
    and not exists (
      select 1 from public.listings existing
      where existing.city_id = v_city and existing.kind = v.kind
        and (existing.slug = v.slug or lower(existing.name) = lower(v.name))
    )
  on conflict (city_id, slug) do nothing;

  -- Normalize both newly inserted rows and existing seed/provider rows.
  update public.listings l set
    name = v.name,
    category_id = v.category_id,
    summary = v.summary,
    lat = c.center_lat,
    lng = c.center_lng,
    phone = v.phone,
    price_unit = v.price_unit,
    publication_status = 'draft',
    operational_status = v.operational_status,
    verification_status = 'unverified',
    last_verified_at = null,
    is_active = true
  from public.cities c, (values
    ('business','hotel','haile-resort-arba-minch','Haile Resort Arba Minch','Resort hotel overlooking the Rift Valley landscape with full-service resort facilities in town. Rates and check-in/out require phone confirmation.','+251974292929','per_night','open'),
    ('business','hotel','paradise-lodge-arba-minch','Paradise Lodge Arba Minch','Lodge with relaxed huts, restaurant/bar, outdoor pool and spa. Room rates and Wi-Fi/AC/hot-water specifics require confirmation.','+251905777744','per_night','open'),
    ('business','lodge','soma-lodge','Soma Lodge','Hotel along Bekele Molla Road in the Fecha area. No phone listed on Google; rates and amenities require an on-site visit.',null,'per_night','open'),
    ('business','hotel','bekele-mola-hotel','Bekele Mola Hotel','Long-standing hotel property in Arba Minch. Rates, amenities and check-in/out require phone confirmation.','+251468810046','per_night','open'),
    ('business','resort','jinka-resort-arba-minch','Jinka Resort - Arbaminch','Resort property listed as open 24 hours. Rates, amenities and check-in/out policies require confirmation.','+251905993399','per_night','open'),
    ('business','resort','kuriftu-resort-spa-arba-minch','Kuriftu Resort & Spa Arba Minch','Resort and spa property in Arba Minch. Rates, amenities and check-in/out require confirmation.','+251999222211','per_night','open'),
    ('business','restaurant','mamush-mamy-fresh-fish','Mamush & Mamy Fresh Fish','Local fresh-fish dining spot. Listed hours daily 06:30–19:00. No phone listed; menu, prices and fasting options require a visit.',null,'per_meal','open'),
    ('business','restaurant','akkoo-conspagna-arba-minch','Akkoo Conspagna - Arba Minch','Ethiopian restaurant listed as open 24 hours. Menu, meal prices and dietary/fasting options require confirmation.','+251912986981','per_meal','open'),
    ('business','guide','arba-minch-tour-travel-assoc','ARBA Minch Tour and Travel Association','Tour and travel association listed as open 24 hours. Guide names, languages, rates and licenses require direct outreach.','+251907076778','per_trip','open'),
    ('essential','bank','dashen-bank-arba-minch','Dashen Bank','Bank appearing in Arba Minch bank/ATM results. Visa/Mastercard ATM acceptance, forex, phone and hours require branch confirmation.',null,'unknown','open'),
    ('essential','sim','arba-minch-telecom','Arba Minch Telecommunication','Telecommunications service provider. SIM/ID requirements, hours and 24h status require confirmation.','+251930528318','unknown','open'),
    ('essential','hospital','arba-minch-general-hospital','Arba Minch General Hospital','Government hospital listed as open 24 hours. Emergency/switchboard phone not listed on Google — obtain and verify locally.',null,'unknown','open'),
    ('essential','police','arba-minch-city-police','Arba Minch City Police Station','City police station. Phone listed on Google; call-verify before treating as a confirmed emergency line.','+251916341783','unknown','open')
  ) as v(kind, category_id, slug, name, summary, phone, price_unit, operational_status)
  where c.id = v_city and l.city_id = v_city and l.kind = v.kind
    and (l.slug = v.slug or lower(l.name) = lower(v.name));

  insert into public.hotel_details (listing_id, amenities, price_note)
  select distinct on (l.id) l.id, v.amenities,
    'Room rates, check-in/out and Wi-Fi/AC/hot-water require direct confirmation.'
  from public.listings l
  join (values
    ('haile-resort-arba-minch','Haile Resort Arba Minch','{}'::text[]),
    ('paradise-lodge-arba-minch','Paradise Lodge Arba Minch','{restaurant,pool,spa}'::text[]),
    ('soma-lodge','Soma Lodge','{}'::text[]),
    ('bekele-mola-hotel','Bekele Mola Hotel','{}'::text[]),
    ('jinka-resort-arba-minch','Jinka Resort - Arbaminch','{}'::text[]),
    ('kuriftu-resort-spa-arba-minch','Kuriftu Resort & Spa Arba Minch','{}'::text[])
  ) as v(slug, name, amenities) on l.slug = v.slug or lower(l.name) = lower(v.name)
  where l.city_id = v_city and l.kind = 'business'
  order by l.id
  on conflict (listing_id) do update
    set amenities = excluded.amenities, price_note = excluded.price_note;

  insert into public.restaurant_details (listing_id, cuisines, opening_hours, signature_note)
  select distinct on (l.id) l.id, v.cuisines, v.opening_hours, v.signature_note
  from public.listings l
  join (values
    ('mamush-mamy-fresh-fish','Mamush & Mamy Fresh Fish',array['Ethiopian','Fresh Fish']::text[],'Daily 06:30–19:00','Fresh fish spot; whole vs fillet, lake source, prices and fasting options to confirm.'),
    ('akkoo-conspagna-arba-minch','Akkoo Conspagna - Arba Minch',array['Ethiopian']::text[],'Open 24 hours (listed)','Ethiopian restaurant; menu, prices and fasting options to confirm.')
  ) as v(slug, name, cuisines, opening_hours, signature_note)
    on l.slug = v.slug or lower(l.name) = lower(v.name)
  where l.city_id = v_city and l.kind = 'business'
  order by l.id
  on conflict (listing_id) do update
    set cuisines = excluded.cuisines, opening_hours = excluded.opening_hours,
        signature_note = excluded.signature_note;

  insert into public.essential_details (listing_id, service_type, is_24h, notes)
  select distinct on (l.id) l.id, v.service_type, v.is_24h, v.notes
  from public.listings l
  join (values
    ('dashen-bank-arba-minch','Dashen Bank','bank',false,'Visa/Mastercard ATM acceptance, forex, phone and hours require branch confirmation.'),
    ('arba-minch-telecom','Arba Minch Telecommunication','sim',false,'SIM/ID requirements, hours and 24h status require confirmation.'),
    ('arba-minch-general-hospital','Arba Minch General Hospital','hospital',true,'Listed open 24h. Emergency/switchboard phone not listed — obtain and verify.'),
    ('arba-minch-city-police','Arba Minch City Police Station','police',false,'Phone listed on Google; call-verify before using as emergency line.')
  ) as v(slug, name, service_type, is_24h, notes)
    on l.slug = v.slug or lower(l.name) = lower(v.name)
  where l.city_id = v_city and l.kind = 'essential'
  order by l.id
  on conflict (listing_id) do update
    set service_type = excluded.service_type, is_24h = excluded.is_24h, notes = excluded.notes;

  insert into public.guide_details (listing_id, service_areas)
  select l.id, 'Arba Minch area'
  from public.listings l
  where l.city_id = v_city and l.kind = 'business'
    and (l.slug = 'arba-minch-tour-travel-assoc'
      or lower(l.name) = lower('ARBA Minch Tour and Travel Association'))
  on conflict (listing_id) do update set service_areas = excluded.service_areas;

  -- Keep dish translations and pricing unverified pending local review.
  update public.dishes d set
    name_en = v.name_en,
    name_am = v.name_am,
    description = v.description,
    ingredients = v.ingredients,
    dietary_tags = v.dietary_tags,
    verification_status = 'unverified',
    is_active = true
  from (values
    ('Kocho (Enset Bread)','Kocho','ቆጮ','Fermented bread-like staple prepared from scraped and pulverized enset ("false banana") pulp and corm; typically served with stews, greens or cheese. Gamo term, local price and vendors pending community verification.','Fermented enset (false banana) pulp and corm',array['traditional','vegetarian']::text[]),
    ('Kurkufa & Qotso','Kurkufa',null,'Regional enset/highland preparation referenced in southern food notes. Preparation, Gamo naming, price and best spots pending local cook/elder verification.','Enset / highland grains and greens',array['traditional']::text[])
  ) as v(old_name, name_en, name_am, description, ingredients, dietary_tags)
  where lower(d.name_en) = lower(v.old_name);

  insert into public.dishes (name_en, name_am, description, ingredients, dietary_tags, verification_status, is_active)
  select v.name_en, v.name_am, v.description, v.ingredients, v.dietary_tags, 'unverified', true
  from (values
    ('Kocho','ቆጮ','Fermented bread-like staple prepared from scraped and pulverized enset ("false banana") pulp and corm; typically served with stews, greens or cheese. Gamo term, local price and vendors pending community verification.','Fermented enset (false banana) pulp and corm',array['traditional','vegetarian']::text[]),
    ('Kurkufa',null,'Regional enset/highland preparation referenced in southern food notes. Preparation, Gamo naming, price and best spots pending local cook/elder verification.','Enset / highland grains and greens',array['traditional']::text[]),
    ('Qotso',null,'Regional enset/highland preparation referenced in southern food notes. Details pending local verification.','Enset / highland grains and greens',array['traditional']::text[])
  ) as v(name_en, name_am, description, ingredients, dietary_tags)
  where not exists (
    select 1 from public.dishes d where lower(d.name_en) = lower(v.name_en)
  );

  -- This candidate remains invisible to non-admin users until call-tested.
  insert into public.emergency_contacts (city_id, kind, label, org, phone, verification_status)
  select v_city, 'police', 'Limat Police', 'Limat Police Station', '+251916341783', 'unverified'
  where not exists (
    select 1 from public.emergency_contacts e
    where e.city_id = v_city and e.phone = '+251916341783'
  );
end $$;

commit;
