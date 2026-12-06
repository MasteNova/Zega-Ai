import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, ArrowRight, Utensils, Sparkles, Banknote, BookOpen, ShieldAlert } from 'lucide-react';
import clsx from 'clsx';
import { listDishes, searchListings, track } from '../lib/api2';
import { listDestinations } from '../lib/api';
import type { Destination } from '../types';
import type { Dish, Kind, Listing } from '../lib/types2';
import { friendlyError } from '../lib/supabase';
import { dishPhoto } from '../lib/catalogImages';
import ListingCard from '../components/ListingCard';
import DestinationCard from '../components/DestinationCard';
import { usePageSeo } from '../components/SeoHead';
import { PageTitle, Input, Skeleton, ErrorState, EmptyState, Button, Card, Badge } from '../components/ui';
import { range } from '../lib/format';

const KINDS: { id: Kind | null; label: string }[] = [
  { id: null, label: 'All' },
  { id: 'attraction', label: 'Attractions' },
  { id: 'business', label: 'Hotels & food' },
  { id: 'essential', label: 'Essentials' }
];

const POPULAR_KEYWORDS = [
  'Nech Sar',
  'Lake Chamo',
  'Dorze',
  'Forty Springs',
  'Hotel',
  'Resort',
  'Fresh Fish',
  'Kocho',
  'Kurkufa',
  'Hospital',
  'ATM',
  'Bajaj',
  'Gamo'
];

const TOOL_SHORTCUTS = [
  {
    to: '/fares',
    icon: Banknote,
    title: 'Fair Bajaj, Minibus & Boat Fares',
    desc: 'Compare driver quotes in Arba Minch (Sikela ↔ Shecha, Lake Chamo, Dorze).',
    keywords: ['bajaj', 'fare', 'price', 'taxi', 'minibus', 'boat', 'etb', 'shecha', 'sikela']
  },
  {
    to: '/phrases',
    icon: BookOpen,
    title: 'Gamo & Amharic Driver Phrasebook',
    desc: 'Speak with drivers and markets in English, Amharic, and Standard Gamotstso.',
    keywords: ['gamo', 'amharic', 'phrase', 'language', 'hello', 'driver', 'speak', 'translate']
  },
  {
    to: '/planner',
    icon: Sparkles,
    title: 'AI Trip Planner',
    desc: 'Generate a custom time- and ETB-budget-aware Arba Minch itinerary.',
    keywords: ['plan', 'itinerary', 'trip', 'schedule', 'tour', 'day', 'hours', 'budget']
  },
  {
    to: '/safety',
    icon: ShieldAlert,
    title: 'Emergency SOS & Safety (991 / 907)',
    desc: 'Quick-dial police, ambulance, and send GPS SOS alerts to responders.',
    keywords: ['sos', 'emergency', 'police', 'ambulance', '991', '907', 'help', 'safety']
  }
];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const initialQ = params.get('q') ?? '';
  const [q, setQ] = useState(initialQ);
  const [kind, setKind] = useState<Kind | null>(null);
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  usePageSeo(
    q.trim()
      ? { title: `Search "${q.trim()}" in Arba Minch — Zega-AI` }
      : undefined
  );

  const runSearch = async (queryText: string, selectedKind: Kind | null) => {
    setBusy(true);
    setErr(null);
    const term = queryText.trim();
    const lower = term.toLowerCase();

    try {
      const [listingHits, allDests, allDishes] = await Promise.all([
        searchListings({ query: term, kind: selectedKind }),
        selectedKind === null || selectedKind === 'attraction' ? listDestinations() : Promise.resolve([]),
        selectedKind === null || selectedKind === 'business' ? listDishes() : Promise.resolve([])
      ]);

      const destHits = lower
        ? allDests.filter((d) =>
            `${d.name} ${d.description ?? ''} ${d.category_id ?? ''} ${d.interests.join(' ')}`
              .toLowerCase()
              .includes(lower)
          )
        : allDests;

      const dishHits = lower
        ? allDishes.filter((d) =>
            `${d.name_en} ${d.name_am ?? ''} ${d.name_gamo ?? ''} ${d.description ?? ''} ${d.dietary_tags.join(' ')}`
              .toLowerCase()
              .includes(lower)
          )
        : [];

      setListings(listingHits);
      setDestinations(destHits);
      setDishes(dishHits);
      track('search', null, null, { q: term, kind: selectedKind });
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const urlQ = params.get('q') ?? '';
    setQ(urlQ);
    runSearch(urlQ, kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, kind]);

  const onSubmit = (override?: string) => {
    const nextQ = (override ?? q).trim();
    setQ(nextQ);
    if (nextQ) setParams({ q: nextQ });
    else setParams({});
    runSearch(nextQ, kind);
  };

  const lowerQ = q.trim().toLowerCase();
  const matchedTools = lowerQ
    ? TOOL_SHORTCUTS.filter((t) => t.keywords.some((kw) => lowerQ.includes(kw) || kw.includes(lowerQ)))
    : [];

  const totalCount = (listings?.length ?? 0) + destinations.length + dishes.length + matchedTools.length;

  return (
    <div className="space-y-6">
      <PageTitle
        title="Search Zega"
        sub="Search across Arba Minch attractions, hotels, Gebeta food, dishes, fares, and essential services."
      />

      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
              placeholder="Search keywords: Nech Sar, hotel, fish, kocho, bajaj, hospital…"
              className="pl-10 rounded-full"
            />
          </div>
          <Button onClick={() => onSubmit()} disabled={busy} className="rounded-full px-5">
            Search
          </Button>
        </div>

        {/* Popular Keyword Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-ink/50 mr-1">Keywords:</span>
          {POPULAR_KEYWORDS.map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() => onSubmit(kw)}
              className={clsx(
                'rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors',
                lowerQ === kw.toLowerCase()
                  ? 'bg-forest text-white'
                  : 'bg-mint-soft text-forest hover:bg-mint/40'
              )}
            >
              {kw}
            </button>
          ))}
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {KINDS.map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={() => setKind(k.id)}
              className={clsx(
                'rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors',
                kind === k.id
                  ? 'bg-forest text-white border-forest'
                  : 'bg-white text-ink/75 border-black/10 hover:bg-ivory-dark'
              )}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>

      {busy && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-56" />)}
        </div>
      )}

      {err && <ErrorState message={err} onRetry={() => onSubmit()} />}

      {!busy && !err && listings !== null && totalCount === 0 && (
        <EmptyState
          title="No matching results"
          hint="Try keywords like Nech Sar, Lake Chamo, Dorze, hotel, fish, kocho, bajaj, or hospital."
        />
      )}

      {!busy && !err && matchedTools.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-ink/50">
            Tools &amp; Guides
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {matchedTools.map((tool) => (
              <Link key={tool.to} to={tool.to} className="group">
                <Card className="p-4 flex items-center justify-between gap-3 hover:shadow-elevated hover:-translate-y-0.5 transition-all">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-mint-soft text-forest flex items-center justify-center shrink-0">
                      <tool.icon size={18} />
                    </span>
                    <div>
                      <p className="font-display font-bold text-sm text-forest">{tool.title}</p>
                      <p className="text-xs text-ink/60 mt-0.5">{tool.desc}</p>
                    </div>
                  </div>
                  <ArrowRight size={15} className="text-ink/40 group-hover:text-forest shrink-0" />
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!busy && !err && listings && listings.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-ink/50">
            Hotels, Dining &amp; Essentials ({listings.length})
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings.map((l) => <ListingCard key={l.id} l={l} />)}
          </div>
        </section>
      )}

      {!busy && !err && destinations.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-ink/50">
            Destinations &amp; Attractions ({destinations.length})
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {destinations.map((d) => <DestinationCard key={d.id} d={d} />)}
          </div>
        </section>
      )}

      {!busy && !err && dishes.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-ink/50">
            Traditional Dishes ({dishes.length})
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {dishes.map((d) => {
              const photo = dishPhoto(d.name_en);
              return (
                <Link key={d.id} to={`/gebeta#dish-${d.id}`} className="group">
                  <Card className="overflow-hidden flex h-full hover:shadow-elevated hover:-translate-y-0.5 transition-all">
                    <div className="w-28 bg-ivory-dark shrink-0 relative">
                      <img
                        src={photo ?? '/images/dest-dorze-village.jpg'}
                        alt={d.name_en}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3.5 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display font-bold text-sm text-forest inline-flex items-center gap-1.5">
                          <Utensils size={13} /> {d.name_en}
                        </p>
                        {d.typical_price_min != null && (
                          <Badge tone="green">{range(d.typical_price_min, d.typical_price_max ?? d.typical_price_min)}</Badge>
                        )}
                      </div>
                      <p className="text-xs text-ink/60 mt-1 line-clamp-2">{d.description}</p>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
