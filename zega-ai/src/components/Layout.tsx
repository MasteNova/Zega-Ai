import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Home, Compass, Sparkles, Banknote, ShieldAlert, BookOpen, Bookmark,
  Info, Settings, LogIn, Menu, X, WifiOff, LayoutDashboard, Leaf,
  Bed, Utensils, HeartPulse, Search, Sparkle, Store
} from 'lucide-react';
import clsx from 'clsx';
import { useI18n, type Lang } from '../i18n';
import { useOnline } from '../state/online';
import { useAuth } from '../state/auth';
import SeoHead from './SeoHead';

export default function Layout({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const online = useOnline();
  const { session, profile } = useAuth();
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  const staff = profile?.role === 'admin' || profile?.role === 'responder';

  const bottom = [
    { to: '/', icon: Home, label: t('home') },
    { to: '/explore', icon: Compass, label: t('explore') },
    { to: '/planner', icon: Sparkles, label: t('planner') },
    { to: '/fares', icon: Banknote, label: t('fares') },
    { to: '/safety', icon: ShieldAlert, label: t('safety') }
  ];
  const more = [
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/hotels', icon: Bed, label: 'Hotels' },
    { to: '/gebeta', icon: Utensils, label: 'Gebeta' },
    { to: '/essentials', icon: HeartPulse, label: 'Essentials' },
    { to: '/new', icon: Sparkle, label: "What's new" },
    { to: '/phrases', icon: BookOpen, label: t('phrases') },
    { to: '/saved', icon: Bookmark, label: t('saved') },
    { to: '/portal', icon: Store, label: 'For businesses' },
    { to: '/preferences', icon: Settings, label: t('preferences') },
    { to: '/about', icon: Info, label: t('about') }
  ];

  const topNav = [
    { to: '/', label: t('home'), end: true },
    { to: '/explore', label: t('explore') },
    { to: '/hotels', label: 'Hotels' },
    { to: '/gebeta', label: 'Gebeta' },
    { to: '/planner', label: t('planner') },
    { to: '/fares', label: t('fares') },
    { to: '/phrases', label: t('phrases') }
  ];

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      <SeoHead />
      {!online && (
        <div className="bg-terra text-white text-xs md:text-sm px-4 py-2 flex items-center gap-2 justify-center">
          <WifiOff size={14} /> {t('offline')}
        </div>
      )}
      {lang === 'gamo' && (
        <div className="bg-mint-soft text-forest text-xs px-4 py-1.5 text-center font-medium">{t('gamoNotice')}</div>
      )}

      {/* Clean Botanical Light Navbar */}
      <header className="sticky top-0 z-[1000] bg-white/90 backdrop-blur-md border-b border-black/5 transition-shadow">
        <div className="max-w-[1220px] mx-auto px-4 md:px-6 h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 rounded-full hover:bg-mint-soft text-forest transition-colors"
              aria-label="Menu"
              onClick={() => setDrawer(true)}
            >
              <Menu size={20} />
            </button>
            <Link to="/" className="flex items-center gap-2.5 group">
              <span className="w-8 h-8 rounded-full bg-forest text-mint flex items-center justify-center transition-transform duration-300 group-hover:scale-105 shadow-sm">
                <Leaf size={15} strokeWidth={2.4} />
              </span>
              <span className="font-display font-bold text-ink text-lg tracking-tight">Zega-AI</span>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-1 text-[13px] font-medium">
            {topNav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  clsx(
                    'px-3 py-2 rounded-full transition-all duration-200',
                    isActive
                      ? 'text-ink font-semibold bg-mint-soft'
                      : 'text-ink/65 hover:text-ink hover:bg-ivory-dark'
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/search"
              aria-label="Search directory"
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-full text-ink/70 hover:text-forest hover:bg-ivory-dark transition-colors"
            >
              <Search size={15} />
            </Link>
            {staff && (
              <Link
                to="/admin"
                className="hidden lg:inline-flex items-center gap-1 text-xs font-semibold text-forest bg-mint-soft px-3 py-1.5 rounded-full hover:bg-mint/40 transition-colors"
              >
                <LayoutDashboard size={13} /> {t('admin')}
              </Link>
            )}
            <select
              aria-label={t('language')}
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="hidden sm:block text-xs font-medium rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-ink/80 focus:outline-none focus:border-forest cursor-pointer transition-colors hover:border-black/25"
            >
              <option value="en">EN</option>
              <option value="am">አማ</option>
              <option value="gamo">Gamo</option>
            </select>
            {!session && (
              <Link
                to="/login"
                className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium text-ink/70 hover:text-ink px-2.5 py-1.5 rounded-full hover:bg-ivory-dark transition-colors"
              >
                <LogIn size={13} /> <span>{t('login')}</span>
              </Link>
            )}
            <Link
              to="/safety"
              className="hidden sm:inline-flex items-center rounded-full border border-red-200 bg-red-50/80 text-terra px-3.5 py-2 text-xs font-semibold hover:bg-red-100 transition-all duration-200"
            >
              SOS 991
            </Link>
            <Link
              to="/planner"
              className="inline-flex items-center gap-1.5 rounded-full bg-mint text-ink px-4 py-2 text-xs font-bold hover:bg-mint-dark shadow-sm transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
            >
              Plan Trip
            </Link>
          </div>
        </div>
      </header>

      <main
        key={location.pathname}
        className="flex-1 max-w-[1220px] w-full mx-auto px-4 md:px-6 py-6 md:py-8 pb-24 md:pb-12 animate-fade-up"
      >
        {children}
      </main>

      {/* Clean Light Footer */}
      <footer className="hidden md:block bg-white/80 border-t border-black/5 mt-10">
        <div className="max-w-[1220px] mx-auto px-6 py-10 grid grid-cols-6 gap-8 text-xs">
          <div className="col-span-2 space-y-3">
            <Link to="/" className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <span className="w-7 h-7 rounded-full bg-forest text-mint flex items-center justify-center">
                <Leaf size={13} strokeWidth={2.4} />
              </span>
              Zega-AI
            </Link>
            <p className="text-ink/60 leading-relaxed max-w-xs">
              Intelligent, honest travel companion for Arba Minch and the Gamo Zone. Map data © OpenStreetMap contributors.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-ink">Explore</p>
            <ul className="space-y-2 text-ink/65">
              <li><Link to="/explore" className="hover:text-forest transition-colors">Destinations</Link></li>
              <li><Link to="/hotels" className="hover:text-forest transition-colors">Hotels &amp; Lodges</Link></li>
              <li><Link to="/gebeta" className="hover:text-forest transition-colors">Gebeta Dining</Link></li>
              <li><Link to="/search" className="hover:text-forest transition-colors">Search Directory</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-ink">Tools</p>
            <ul className="space-y-2 text-ink/65">
              <li><Link to="/planner" className="hover:text-forest transition-colors">AI Planner</Link></li>
              <li><Link to="/fares" className="hover:text-forest transition-colors">Fair Fares</Link></li>
              <li><Link to="/phrases" className="hover:text-forest transition-colors">Phrasebook</Link></li>
              <li><Link to="/essentials" className="hover:text-forest transition-colors">Essentials</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-ink">Support</p>
            <ul className="space-y-2 text-ink/65">
              <li><Link to="/safety" className="font-semibold text-terra hover:underline">Police: 991</Link></li>
              <li><Link to="/safety" className="text-ink/70 hover:text-forest transition-colors">Ambulance: 907</Link></li>
              <li><Link to="/new" className="hover:text-forest transition-colors">What&apos;s new</Link></li>
              <li><Link to="/portal" className="hover:text-forest transition-colors">For businesses</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-ink">Languages &amp; More</p>
            <div className="flex flex-wrap items-center gap-1.5 text-ink/65">
              <button type="button" onClick={() => setLang('en')} className={clsx('hover:text-forest', lang === 'en' && 'font-semibold text-forest')}>English</button>
              <span>·</span>
              <button type="button" onClick={() => setLang('am')} className={clsx('hover:text-forest', lang === 'am' && 'font-semibold text-forest')}>አማርኛ</button>
              <span>·</span>
              <button type="button" onClick={() => setLang('gamo')} className={clsx('hover:text-forest', lang === 'gamo' && 'font-semibold text-forest')}>Gamo</button>
            </div>
            <ul className="space-y-1.5 pt-1 text-ink/65">
              <li><Link to="/saved" className="hover:text-forest transition-colors">Saved Trips</Link></li>
              <li><Link to="/preferences" className="hover:text-forest transition-colors">Offline PWA</Link></li>
              <li><Link to="/about" className="hover:text-forest transition-colors">About</Link></li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-[1000] bg-white/95 backdrop-blur-md border-t border-black/10 grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {bottom.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors',
                n.to === '/safety'
                  ? 'text-terra'
                  : isActive
                    ? 'text-forest font-semibold'
                    : 'text-ink/50'
              )
            }
          >
            <n.icon size={19} /> {n.label}
          </NavLink>
        ))}
      </nav>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[1100] bg-ink/45 backdrop-blur-xs md:hidden" onClick={() => setDrawer(false)}>
          <div
            className="absolute right-0 top-0 bottom-0 w-72 bg-white p-5 shadow-2xl overflow-y-auto animate-slide-in-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-black/10">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-forest text-mint flex items-center justify-center">
                  <Leaf size={13} strokeWidth={2.4} />
                </span>
                <span className="font-display font-bold text-ink">Zega-AI</span>
              </div>
              <button
                aria-label="Close menu"
                onClick={() => setDrawer(false)}
                className="p-1.5 rounded-full hover:bg-mint-soft text-ink/70"
              >
                <X size={18} />
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {[...bottom, ...more].map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/'}
                  onClick={() => setDrawer(false)}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
                      isActive ? 'bg-forest text-white' : 'text-ink/80 hover:bg-mint-soft hover:text-forest'
                    )
                  }
                >
                  <n.icon size={18} /> {n.label}
                </NavLink>
              ))}
              {staff && (
                <NavLink
                  to="/admin"
                  onClick={() => setDrawer(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-forest hover:bg-mint-soft"
                >
                  <LayoutDashboard size={18} /> {t('admin')}
                </NavLink>
              )}
              {!session && (
                <NavLink
                  to="/login"
                  onClick={() => setDrawer(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-forest hover:bg-mint-soft mt-2 border-t border-black/10 pt-3"
                >
                  <LogIn size={18} /> {t('login')}
                </NavLink>
              )}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
