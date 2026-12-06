import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, Leaf, Compass, Droplets, Home as HomeIcon, ShieldAlert, ListFilter
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { listDestinations, listRoutes } from '../lib/api';
import { friendlyError } from '../lib/supabase';
import { Skeleton, ErrorState } from '../components/ui';
import { Reveal } from '../components/Motion';

const HERO_CARDS = [
  {
    to: '/planner',
    img: '/images/hero-forty-springs.jpg',
    title: 'AI Trip Planner',
    sub: 'Time & ETB-aware routes.',
    offset: ''
  },
  {
    to: '/fares',
    img: '/images/dest-chamo-crocodiles.jpg',
    title: 'Fair Bajaj & Boat',
    sub: 'Compare quotes locally.',
    offset: 'lg:-translate-x-8'
  },
  {
    to: '/phrases',
    img: '/images/dest-dorze-village.jpg',
    title: 'Driver Phrasebook',
    sub: 'EN · አማ · Gamo cards.',
    offset: ''
  }
];

const SHOWCASE_CARDS = [
  {
    to: '/explore?q=Chamo',
    img: '/images/dest-chamo-crocodiles.jpg',
    icon: Compass,
    title: 'Lake Chamo Safari',
    sub: 'Boat docks & Crocodile Market.'
  },
  {
    to: '/explore?q=Springs',
    img: '/images/hero-forty-springs.jpg',
    icon: Droplets,
    title: 'Forty Springs',
    sub: 'Nech Sar groundwater trails.'
  },
  {
    to: '/explore?q=Dorze',
    img: '/images/dest-dorze-village.jpg',
    icon: HomeIcon,
    title: 'Dorze Highlands',
    sub: 'Bamboo homes & weaving.'
  }
];

const CURATED_FALLBACK = [
  {
    id: 'lake-chamo',
    tag: '2.5 hrs · Boat',
    title: 'Lake Chamo Safari',
    desc: 'Est. 1,500–2,500 ETB per boat for crocodiles and hippos.',
    img: '/images/dest-chamo-crocodiles.jpg',
    to: '/planner'
  },
  {
    id: 'nech-sar',
    tag: '4 hrs · Nature',
    title: 'Nech Sar & Springs',
    desc: 'Est. 100–200 ETB entry for springs and Bridge of God.',
    img: '/images/hero-nechisar.jpg',
    to: '/planner'
  },
  {
    id: 'dorze-heritage',
    tag: 'Half Day · Culture',
    title: 'Dorze Heritage',
    desc: 'Est. 100–200 ETB minibus to bamboo homes & weaving.',
    img: '/images/dest-dorze-village.jpg',
    to: '/planner'
  }
];

const FARE_PRESETS = [
  { id: 'shecha', label: 'Sikela → Shecha', min: 50, max: 80, text: '50–80 ETB' },
  { id: 'chamo', label: 'Sikela → Chamo', min: 150, max: 250, text: '150–250 ETB' }
] as const;

export default function Home() {
  const nav = useNavigate();
  const [search, setSearch] = useState('');
  const [presetId, setPresetId] = useState<string>('shecha');
  const [quote, setQuote] = useState('');
  const [verdict, setVerdict] = useState<{ tone: 'fair' | 'high' | 'low'; text: string } | null>(null);

  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['destinations'], queryFn: listDestinations });
  const { data: routesData } = useQuery({ queryKey: ['routes'], queryFn: listRoutes });

  const farePresets = useMemo(() => {
    if (routesData) {
      const valid = routesData.filter((r) => r.fare_min != null && r.fare_max != null);
      if (valid.length >= 2) {
        return valid.slice(0, 2).map((r) => ({
          id: r.id,
          label: `${r.origin} → ${r.destination}`,
          min: Number(r.fare_min),
          max: Number(r.fare_max),
          text: `${r.fare_min}–${r.fare_max} ETB`
        }));
      }
    }
    return [...FARE_PRESETS];
  }, [routesData]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    nav(search.trim() ? `/search?q=${encodeURIComponent(search.trim())}` : '/search');
  };

  const activePreset = farePresets.find((p) => p.id === presetId) ?? farePresets[0];

  const onVerifyFare = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(quote);
    if (!quote.trim() || Number.isNaN(num) || num <= 0) {
      setVerdict(null);
      return;
    }
    if (num < activePreset.min) {
      setVerdict({ tone: 'low', text: `${num} ETB is below typical ${activePreset.text} — confirm drop-off.` });
    } else if (num <= activePreset.max) {
      setVerdict({ tone: 'fair', text: `${num} ETB is within fair local range (${activePreset.text}).` });
    } else {
      setVerdict({ tone: 'high', text: `${num} ETB is above ${activePreset.text} — try negotiating.` });
    }
  };

  const curatedCards = useMemo(() => {
    if (data && data.length >= 3) {
      const withImgs = data.filter((d) => d.is_active && d.image_url);
      if (withImgs.length >= 3) {
        return withImgs.slice(0, 3).map((d, i) => ({
          id: d.id,
          tag: CURATED_FALLBACK[i]?.tag ?? `${d.visit_minutes} min`,
          title: d.name,
          desc: d.description ?? CURATED_FALLBACK[i]?.desc ?? 'Verified Arba Minch destination.',
          img: d.image_url || CURATED_FALLBACK[i].img,
          to: `/destination/${d.id}`
        }));
      }
    }
    return CURATED_FALLBACK;
  }, [data]);

  return (
    <div className="space-y-14 md:space-y-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl px-5 sm:px-8 md:px-10 pt-6 pb-6">
        {/* Full-bleed Arba Minch roundabout background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <img
            src="/images/hero-roundabout.jpg"
            alt="Arba Minch roundabout aerial view"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ivory/50 via-ivory/30 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-ivory/25 via-transparent to-ivory/50" />
        </div>

        <div className="relative z-10 grid lg:grid-cols-12 gap-8 lg:gap-6 items-center pt-4">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-5 animate-fade-up">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft text-forest px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em]">
              <Leaf size={12} /> Together for Arba Minch &amp; Gamo Zone
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.06] tracking-tight text-ink">
              Explore <span className="text-forest">Nature,</span>
              <br />
              Travel Smarter.
            </h1>

            <p className="text-sm sm:text-base text-ink/70 max-w-lg leading-relaxed">
              AI-planned routes, fair bajaj &amp; boat estimates, Gamo &amp; Amharic driver cards, and direct responder SOS — built for real travel in southern Ethiopia.
            </p>

            {/* Inline Pill Search Bar */}
            <form
              onSubmit={onSearch}
              className="flex items-center bg-white rounded-full shadow-card border border-black/5 p-1.5 pl-4 max-w-md transition-shadow focus-within:shadow-elevated"
            >
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nech Sar, Lake Chamo, Dorze…"
                className="flex-1 bg-transparent text-xs sm:text-sm text-ink placeholder:text-ink/40 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-forest text-white px-4 py-2.5 text-xs font-semibold hover:bg-forest-600 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 shrink-0"
              >
                Plan Route <ArrowRight size={13} />
              </button>
            </form>

            {/* Real Photo Avatars Trust Strip */}
            <div className="flex items-center gap-3 pt-1">
              <div className="flex -space-x-2">
                {[
                  '/images/dest-chamo-crocodiles.jpg',
                  '/images/hero-forty-springs.jpg',
                  '/images/dest-dorze-village.jpg'
                ].map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt={`Arba Minch highlight ${i + 1}`}
                    className="w-7 h-7 rounded-full object-cover border-2 border-white shadow-sm"
                  />
                ))}
              </div>
              <p className="text-xs text-ink/65 font-medium">
                Offline PWA ready · Verified Gamo Zone spots &amp; fares
              </p>
            </div>
          </div>

          {/* Right Staggered Floating Cards with Real Thumbnails */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 items-stretch lg:items-end animate-scale-in">
            {HERO_CARDS.map((card, i) => (
              <div
                key={card.to}
                style={{ animationDelay: `${i * 110}ms` }}
                className={`w-full sm:max-w-[310px] animate-fade-up ${card.offset}`}
              >
                <Link
                  to={card.to}
                  style={{ animationDelay: `${i * 1.4}s` }}
                  className="group flex items-center justify-between gap-3.5 bg-white/95 backdrop-blur-sm rounded-2xl p-3 pr-4 shadow-card border border-black/5 w-full hover:shadow-elevated hover:-translate-y-1 transition-all duration-300 animate-float-slow"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={card.img}
                      alt={card.title}
                      className="w-12 h-11 rounded-xl object-cover shrink-0 transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs sm:text-[13px] text-ink truncate">{card.title}</p>
                      <p className="text-[11px] text-ink/55 truncate mt-0.5">{card.sub}</p>
                    </div>
                  </div>
                  <ArrowRight size={14} className="text-ink/40 group-hover:text-forest group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* 4 Stat Cards Row */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-10">
          {[
            { value: '40+', label: 'Verified Local Spots', danger: false },
            { value: '50–80 ETB', label: 'Sikela–Shecha Bajaj', danger: false },
            { value: '3 Langs', label: 'English · አማርኛ · Gamo', danger: false },
            { value: '991 / 907', label: '24/7 Responder SOS', danger: true }
          ].map((stat, i) => (
            <Reveal key={stat.label} delay={i * 60}>
              <div className="bg-white rounded-2xl border border-black/5 shadow-card px-4 py-5 text-center hover:-translate-y-0.5 hover:shadow-elevated transition-all duration-300">
                <p className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${stat.danger ? 'text-terra' : 'text-ink'}`}>
                  {stat.value}
                </p>
                <p className="text-[11px] text-ink/55 mt-1 font-medium">{stat.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Section 2: Easier, Fairer, Safer + 3 Tall Real Photo Cards */}
      <Reveal>
        <section className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft text-forest px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em]">
              <Compass size={11} /> Arba Minch &amp; Gamo Highlands
            </span>
            <h2 className="font-display text-3xl md:text-[38px] font-bold text-ink leading-[1.12] tracking-tight">
              We&apos;re Making Southern Ethiopia{' '}
              <span className="text-forest">Easier, Fairer, Safer</span> to Explore.
            </h2>
            <p className="text-sm text-ink/65 leading-relaxed">
              Built for travelers navigating Sikela, Shecha, Nech Sar National Park, Lake Chamo, and highland villages like Dorze and Chencha—with transparent fares and offline safety.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/planner"
                className="inline-flex items-center gap-2 rounded-full bg-forest text-white px-5 py-2.5 text-xs font-semibold hover:bg-forest-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5"
              >
                Open AI Planner <ArrowRight size={13} />
              </Link>
              <Link
                to="/fares"
                className="inline-flex items-center rounded-full bg-white border border-black/10 text-ink px-5 py-2.5 text-xs font-semibold hover:bg-ivory-dark transition-all duration-200"
              >
                Check Fair Fares
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {SHOWCASE_CARDS.map((card, i) => (
              <Link
                key={card.title}
                to={card.to}
                style={{ animationDelay: `${i * 80}ms` }}
                className="group relative rounded-2xl overflow-hidden h-[270px] sm:h-[290px] bg-forest shadow-card hover:shadow-elevated hover:-translate-y-1 transition-all duration-300"
              >
                <img
                  src={card.img}
                  alt={card.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white space-y-2">
                  <span className="w-7 h-7 rounded-full bg-white text-forest flex items-center justify-center shadow-sm">
                    <card.icon size={13} />
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-sm leading-snug">{card.title}</h3>
                    <p className="text-[11px] text-white/75 mt-0.5 line-clamp-1">{card.sub}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Section 3: Built For The Field & Directory Strip */}
      <Reveal>
        <section className="border-y border-black/5 py-4 flex flex-wrap items-center justify-between gap-4">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink/40">
            Arba Minch Directory
          </span>
          <div className="flex flex-wrap items-center gap-5 sm:gap-7 text-xs font-semibold text-ink/75">
            <Link to="/hotels" className="hover:text-forest transition-colors">Hotels &amp; Lodges</Link>
            <Link to="/gebeta" className="hover:text-forest transition-colors">Gebeta Dining</Link>
            <Link to="/essentials" className="hover:text-forest transition-colors">Essentials</Link>
            <Link to="/new" className="hover:text-forest transition-colors">What&apos;s New</Link>
            <Link to="/portal" className="hover:text-forest transition-colors">For Businesses</Link>
            <Link to="/safety" className="hover:text-terra transition-colors inline-flex items-center gap-1">
              <ShieldAlert size={13} className="text-terra" /> 991 / 907 SOS
            </Link>
          </div>
        </section>
      </Reveal>

      {/* Section 4: Curated Routes + Lime Bajaj Fare Checker Widget */}
      <Reveal>
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left 3 Route Cards */}
          <div className="lg:col-span-8 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft text-forest px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em]">
              <ListFilter size={11} /> Curated Routes
            </span>

            {isLoading && (
              <div className="grid sm:grid-cols-3 gap-4">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
              </div>
            )}
            {error && <ErrorState message={friendlyError(error)} onRetry={() => refetch()} />}
            {!isLoading && !error && (
              <div className="grid sm:grid-cols-3 gap-4">
                {curatedCards.map((card, i) => (
                  <Link
                    key={card.id}
                    to={card.to}
                    style={{ animationDelay: `${i * 70}ms` }}
                    className="group bg-white rounded-2xl overflow-hidden border border-black/5 shadow-card hover:shadow-elevated hover:-translate-y-1 transition-all duration-300 flex flex-col"
                  >
                    <div className="relative h-36 bg-forest overflow-hidden">
                      <img
                        src={card.img}
                        alt={card.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                      <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/55 backdrop-blur-sm text-white px-2.5 py-0.5 text-[10px] font-semibold">
                        {card.tag}
                      </span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <h3 className="font-display font-bold text-sm text-ink">{card.title}</h3>
                      <p className="text-[11px] text-ink/60 mt-1.5 leading-relaxed line-clamp-2 flex-1">{card.desc}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-forest group-hover:translate-x-0.5 transition-transform">
                        Open in Planner <ArrowRight size={11} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right Copy + Bright Lime Fare Checker Widget */}
          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold text-ink leading-tight tracking-tight">
                Real Routes. Fair Fares. Offline Safety.
              </h2>
              <p className="text-xs text-ink/65 leading-relaxed">
                Verify local bajaj, minibus, and boat quotes before you ride in Arba Minch.
              </p>
              <Link
                to="/planner"
                className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline pt-0.5"
              >
                Build Custom Route <ArrowRight size={12} />
              </Link>
            </div>

            <div className="bg-mint rounded-2xl p-5 shadow-card space-y-3.5 transition-transform duration-300 hover:-translate-y-0.5">
              <div>
                <h3 className="font-display font-bold text-base text-ink">Check Fair Bajaj Fares.</h3>
                <p className="text-[11px] text-ink/75 mt-1 leading-relaxed">
                  Tap a route or enter a driver&apos;s quote to compare against local estimates.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {farePresets.map((p) => {
                  const active = p.id === activePreset.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPresetId(p.id);
                        setVerdict(null);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all duration-200 ${
                        active
                          ? 'bg-forest text-white shadow-sm'
                          : 'bg-white/85 text-ink hover:bg-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={onVerifyFare} className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={quote}
                  onChange={(e) => {
                    setQuote(e.target.value);
                    if (verdict) setVerdict(null);
                  }}
                  placeholder="Driver quote (ETB)"
                  className="flex-1 min-w-0 rounded-full bg-white px-3.5 py-2 text-xs text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-forest/30"
                />
                <button
                  type="submit"
                  className="rounded-full bg-forest text-white px-4 py-2 text-xs font-semibold hover:bg-forest-600 transition-colors shrink-0"
                >
                  Verify
                </button>
              </form>

              {verdict && (
                <p
                  className={`text-[11px] font-semibold px-3 py-1.5 rounded-xl animate-fade-up ${
                    verdict.tone === 'fair'
                      ? 'bg-white/85 text-forest'
                      : verdict.tone === 'high'
                        ? 'bg-red-100 text-terra-700'
                        : 'bg-white/85 text-ink'
                  }`}
                >
                  {verdict.text}
                </p>
              )}

              <div className="pt-2 border-t border-black/10 flex items-center justify-between text-xs">
                <span className="text-ink/70 font-medium">Estimated Fare</span>
                <span className="font-display font-bold text-sm text-ink">{activePreset.text}</span>
              </div>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
