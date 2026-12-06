// Database-grounded Travel Buddy with full-catalog retrieval, concierge prompt, and model fallback.
// Deploy: npx supabase functions deploy travel-buddy --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { z } from 'npm:zod@3.23.8';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const Input = z.object({ question: z.string().min(1).max(400), lang: z.enum(['en', 'am']).default('en') });

const STOP = new Set(['what', 'where', 'when', 'who', 'how', 'which', 'are', 'is', 'was', 'were', 'in', 'on', 'at', 'to', 'for', 'of', 'the', 'a', 'an', 'and', 'or', 'can', 'i', 'me', 'my', 'we', 'you', 'do', 'does', 'there', 'here', 'any', 'some', 'best', 'good', 'arba', 'minch', 'please', 'tell', 'about', 'find']);

let cachedModel: string | null = null;

async function listGeminiModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', { headers: { 'x-goog-api-key': keyOr(apiKey) } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.models ?? [])
      .filter((m: any) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m: any) => String(m.name).replace(/^models\//, ''));
  } catch { return []; }
}
const keyOr = (k: string) => k;

async function callGemini(apiKey: string, model: string, system: string, user: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.35, responseMimeType: 'application/json' }
      })
    });
    if (!res.ok) throw new Error(`gemini_http_${res.status}`);
    const text = (await res.json())?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('gemini_empty');
    return text;
  } finally { clearTimeout(timer); }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const parsed = Input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: 'invalid_input' }, 400);
  const { question, lang } = parsed.data;

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const { data: ok } = await db.rpc('check_rate_limit', { p_key: `buddy:${ip}`, p_max: 20, p_window_seconds: 3600 });
  if (ok === false) return json({ error: 'rate_limited' }, 429);

  const [{ data: allRows, error: dbErr }, { data: dishRows, error: dishErr }] = await Promise.all([
    db.from('listings')
      .select('id,name,kind,category_id,summary,price_min,price_max,price_unit,verification_status,operational_status,hotel_details(amenities,price_note),restaurant_details(cuisines,opening_hours,signature_note)')
      .eq('publication_status', 'published').eq('is_active', true)
      .order('verification_status', { ascending: false })
      .limit(100),
    db.from('dishes')
      .select('id,name_en,name_am,name_gamo,description,ingredients,dietary_tags,typical_price_min,typical_price_max,verification_status')
      .eq('is_active', true)
      .limit(60)
  ]);
  if (dbErr) return json({ error: 'db_error', reason: dbErr.message }, 502);
  if (dishErr) return json({ error: 'db_error', reason: dishErr.message }, 502);

  const normalizedQuestion = question.toLowerCase();
  const wantsHotels = /\b(hotel|hotels|stay|stays|lodge|lodges|resort|resorts|accommodation)\b/.test(normalizedQuestion);
  const wantsFood = /\b(food|foods|dish|dishes|eat|eating|meal|meals|restaurant|restaurants|cuisine|cuisines)\b/.test(normalizedQuestion);
  const wantsDishInfo = /\b(food|foods|dish|dishes|eat|eating|meal|meals|kocho|kurkufa|qotso)\b/.test(normalizedQuestion);
  const terms = normalizedQuestion.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w));
  const scored = (allRows ?? []).map((l) => {
    const hay = `${l.name} ${l.kind} ${l.category_id ?? ''} ${l.summary ?? ''}`.toLowerCase();
    const category = l.category_id ?? '';
    const categoryBoost = (wantsHotels && ['hotel', 'lodge', 'resort'].includes(category) ? 5 : 0)
      + (wantsFood && ['restaurant', 'juice', 'cafe'].includes(category) ? 5 : 0);
    const hits = terms.reduce((acc, t) => acc + (hay.includes(t) ? 2 : 0), 0)
      + categoryBoost + (l.verification_status === 'verified' ? 1 : 0);
    return { l, hits };
  }).sort((a, b) => b.hits - a.hits);

  const selected = scored.slice(0, 20).map(({ l }) => l);
  const placeContext = selected.map((l) => {
    const hotel = Array.isArray(l.hotel_details) ? l.hotel_details[0] : l.hotel_details;
    const restaurant = Array.isArray(l.restaurant_details) ? l.restaurant_details[0] : l.restaurant_details;
    return {
      id: l.id,
      name: l.name,
      kind: l.kind,
      category: l.category_id,
      summary: (l.summary ?? '').slice(0, 180),
      price: l.price_min != null ? `${l.price_min}-${l.price_max ?? l.price_min} ETB (${l.price_unit.replace('_', ' ')})` : 'price not listed',
      verified: l.verification_status === 'verified',
      amenities: hotel?.amenities ?? [],
      hotel_notes: hotel?.price_note ?? null,
      cuisines: restaurant?.cuisines ?? [],
      opening_hours: restaurant?.opening_hours ?? null,
      dining_notes: restaurant?.signature_note ?? null
    };
  });
  const selectedDishes = (dishRows ?? [])
    .map((dish) => {
      const hay = `${dish.name_en} ${dish.name_am ?? ''} ${dish.name_gamo ?? ''} ${dish.description ?? ''} ${dish.ingredients ?? ''} ${(dish.dietary_tags ?? []).join(' ')}`.toLowerCase();
      const hits = terms.reduce((acc, term) => acc + (hay.includes(term) ? 2 : 0), 0)
        + (wantsDishInfo ? 2 : 0)
        + (dish.verification_status === 'verified' ? 1 : 0);
      return { dish, hits };
    })
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 20)
    .map(({ dish }) => ({
      id: dish.id,
      name: dish.name_en,
      name_am: dish.name_am,
      name_gamo: dish.name_gamo,
      description: (dish.description ?? '').slice(0, 240),
      ingredients: dish.ingredients,
      dietary_tags: dish.dietary_tags ?? [],
      price: dish.typical_price_min != null
        ? `${dish.typical_price_min}-${dish.typical_price_max ?? dish.typical_price_min} ETB`
        : 'price not listed',
      verified: dish.verification_status === 'verified'
    }));

  if (placeContext.length === 0 && selectedDishes.length === 0) {
    return json({ answer: 'Zega has no published listings or dish data yet. Check back soon or ask your hotel locally.', listing_ids: [], listings: [], dish_ids: [], dishes: [] });
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return json({ error: 'ai_unavailable', reason: 'missing_key' }, 502);

  const system = [
    'You are Zega Travel Buddy, a warm, knowledgeable, and concise local travel concierge for Arba Minch, Ethiopia.',
    'STRICT GROUNDING: Recommend ONLY places, hotels, restaurants, dishes, ingredients, and prices present in the provided catalog context. Never invent places, foods, hotel amenities, restaurant-dish associations, or prices.',
    'HOTELS & FOOD: Use the hotel amenities/notes and restaurant cuisines/hours when provided. Describe traditional dishes only from the dish catalog. No restaurant-to-dish associations are verified unless explicitly present in the catalog.',
    'STYLE: Write natural, well-structured, helpful responses. For recommendations, use short bullet points (using "• ") with practical context (what it is, verified vs unverified/estimate note if relevant). Keep answers crisp (2-5 sentences or 3-5 bullets).',
    'GREETINGS: If the user greets you ("hi", "hello", etc.), welcome them warmly to Arba Minch and briefly mention 2-3 things you can help with (attractions, hotels, local tips).',
    'MISSING DATA: If the catalog lacks a specific category (e.g., pharmacies or restaurants not yet added), politely state that Zega does not have verified listings for that category yet and suggest checking locally or browsing the relevant page.',
    'CITATIONS: Return exact UUIDs of every place you mention in listing_ids and every dish you mention in dish_ids. Do not put dish IDs in listing_ids.',
    `Respond in ${lang === 'am' ? 'Amharic' : 'English'}.`,
    'Return ONLY JSON: {"answer": string, "listing_ids": string[], "dish_ids": string[]}'
  ].join(' ');

  const user = JSON.stringify({ question, catalog: { places: placeContext, dishes: selectedDishes } });

  try {
    let raw = '';
    if (cachedModel) {
      try {
        raw = await callGemini(apiKey, cachedModel, system, user);
      } catch (err) {
        if (String(err).includes('404')) cachedModel = null;
        else throw err;
      }
    }
    if (!cachedModel) {
      const preferred = Deno.env.get('GEMINI_MODEL') ?? 'gemini-2.5-flash-lite';
      try {
        raw = await callGemini(apiKey, preferred, system, user);
        cachedModel = preferred;
      } catch (err) {
        if (!String(err).includes('404')) throw err;
        const avail = await listGeminiModels(apiKey);
        const pick = avail.find((m) => m.includes('flash-lite')) ?? avail.find((m) => m.includes('flash')) ?? avail[0];
        if (!pick) throw new Error('gemini_no_models_available');
        raw = await callGemini(apiKey, pick, system, user);
        cachedModel = pick;
      }
    }
    const out = JSON.parse(raw);
    const byId = new Map(selected.map((l) => [l.id, { id: l.id, name: l.name, category_id: l.category_id, kind: l.kind }]));
    const dishById = new Map(selectedDishes.map((dish) => [dish.id, { id: dish.id, name_en: dish.name }]));
    const ids = Array.isArray(out.listing_ids)
      ? out.listing_ids.filter((id: unknown): id is string => typeof id === 'string' && byId.has(id))
      : [];
    const dishIds = Array.isArray(out.dish_ids)
      ? out.dish_ids.filter((id: unknown): id is string => typeof id === 'string' && dishById.has(id))
      : [];
    const listings = ids.map((id: string) => byId.get(id)!);
    const dishes = dishIds.map((id: string) => dishById.get(id)!);
    return json({ answer: String(out.answer ?? '').slice(0, 1400), listing_ids: ids, listings, dish_ids: dishIds, dishes });
  } catch (e) {
    return json({ error: 'ai_unavailable', reason: e instanceof Error ? e.message : 'unknown' }, 502);
  }
});
