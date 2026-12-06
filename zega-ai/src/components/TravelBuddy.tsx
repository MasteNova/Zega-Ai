import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, X, Send, Sparkles, ArrowUpRight, RotateCcw } from 'lucide-react';
import { askBuddy, type BuddyDishRef, type BuddyListingRef } from '../lib/api2';
import { isConfigured } from '../lib/supabase';
import { useI18n } from '../i18n';
import { useOnline } from '../state/online';
import { friendlyError } from '../lib/supabase';

interface Msg {
  role: 'user' | 'bot';
  text: string;
  listings?: BuddyListingRef[];
  dishes?: BuddyDishRef[];
  ids?: string[];
}

const SUGGESTIONS = [
  'What hotels are in Arba Minch?',
  'What local foods should I try?',
  'Where can I see crocodiles?',
  'Best nature spots for 4 hours?'
];

export default function TravelBuddy() {
  const { lang } = useI18n();
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [msgs, busy, open]);

  const ask = async (override?: string) => {
    const question = (override ?? q).trim();
    if (!question || busy) return;
    setMsgs((m) => [...m, { role: 'user', text: question }]);
    if (!override) setQ('');
    setBusy(true);
    try {
      if (!isConfigured) {
        const lower = question.toLowerCase();
        const answer = lower.includes('hotel') || lower.includes('stay')
          ? 'Top stays in Arba Minch include Haile Resort, Paradise Lodge, and Emerald Resort in Shecha — browse all stays on the Hotels page.'
          : lower.includes('food') || lower.includes('dish') || lower.includes('eat')
            ? 'Try fresh Lake Chamo Nile perch/tilapia, Dorze kocho with honey, and local spiced coffee — see the Gebeta Dining guide!'
            : lower.includes('crocodile') || lower.includes('lake') || lower.includes('chamo')
              ? 'Visit Lake Chamo Boat Landing (Crocodile Market) in the morning (07:30–10:30) or Arba Minch Crocodile Ranch.'
              : 'For a 4-hour nature trip, combine Forty Springs forest walk with Nech Sar National Park or Lake Chamo Boat Safari.';
        setMsgs((m) => [...m, { role: 'bot', text: answer }]);
        return;
      }
      const r = await askBuddy(question, lang === 'am' ? 'am' : 'en');
      setMsgs((m) => [...m, { role: 'bot', text: r.answer, ids: r.listing_ids, listings: r.listings, dishes: r.dishes }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'bot', text: friendlyError(e) }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Travel Buddy"
        className="fixed bottom-20 md:bottom-6 right-4 z-[1050] inline-flex items-center gap-2 rounded-full bg-forest hover:bg-forest-600 text-white px-4 py-3 shadow-elevated transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
      >
        <span className="w-6 h-6 rounded-full bg-mint text-ink flex items-center justify-center">
          {open ? <X size={14} /> : <MessageCircle size={14} />}
        </span>
        <span className="text-xs font-bold tracking-tight pr-0.5">{open ? 'Close' : 'Travel Buddy'}</span>
      </button>

      {open && (
        <div className="fixed bottom-36 md:bottom-24 right-4 z-[1050] w-[min(92vw,24rem)] max-h-[68vh] bg-white rounded-2xl shadow-elevated border border-black/10 flex flex-col overflow-hidden animate-scale-in">
          {/* Header */}
          <div className="px-4 py-3 bg-forest text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-mint text-ink flex items-center justify-center shadow-sm">
                <Sparkles size={15} />
              </span>
              <div>
                <p className="font-display font-bold text-sm leading-tight">Zega Travel Buddy</p>
                <p className="text-[11px] text-white/75">Catalog-grounded Arba Minch concierge</p>
              </div>
            </div>
            {msgs.length > 0 && (
              <button
                onClick={() => setMsgs([])}
                title="Clear chat"
                aria-label="Clear chat"
                className="p-1.5 rounded-lg text-ivory/70 hover:text-ivory hover:bg-white/10"
              >
                <RotateCcw size={14} />
              </button>
            )}
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-ivory">
            {msgs.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-xl bg-white border border-forest/10 p-3 text-xs text-ink/75 leading-relaxed shadow-sm">
                  <p className="font-semibold text-forest mb-1">Selam! Ask me about Arba Minch.</p>
                  <p>I answer strictly from Zega&apos;s directory so I never invent places or prices.</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => ask(s)}
                      disabled={!online || busy}
                      className="text-left text-xs rounded-full border border-forest/20 bg-white px-3 py-1.5 text-forest hover:bg-forest-100 transition-colors disabled:opacity-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {msgs.map((m, i) => {
              const refs: BuddyListingRef[] = m.listings?.length
                ? m.listings
                : (m.ids ?? []).map((id) => ({ id, name: 'View listing', category_id: null, kind: 'attraction' }));
              return (
                <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex flex-col items-start'}>
                  <div
                    className={
                      m.role === 'user'
                        ? 'rounded-2xl rounded-br-sm px-3.5 py-2 text-sm max-w-[85%] bg-forest text-ivory shadow-sm'
                        : 'rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-sm max-w-[90%] bg-white border border-forest/10 text-ink shadow-sm whitespace-pre-line leading-relaxed'
                    }
                  >
                    {m.text}
                  </div>
                  {refs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5 max-w-[92%]">
                      {refs.map((r) => (
                        <Link
                          key={r.id}
                          to={`/listing/${r.id}`}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium rounded-full bg-mint-soft text-forest px-2.5 py-1 hover:bg-mint/40 transition-colors"
                        >
                          {r.name} <ArrowUpRight size={12} />
                        </Link>
                      ))}
                    </div>
                  )}
                  {m.dishes && m.dishes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5 max-w-[92%]">
                      {m.dishes.map((dish) => (
                        <Link
                          key={dish.id}
                          to={`/gebeta#dish-${dish.id}`}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium rounded-full bg-forest-100 text-forest px-2.5 py-1 hover:bg-forest/10 transition-colors"
                        >
                          {dish.name_en} <ArrowUpRight size={12} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-ink/60 bg-white border border-forest/10 rounded-2xl rounded-bl-sm px-3.5 py-2 w-fit shadow-sm">
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-forest/60 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-forest/60 animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-forest/60 animate-bounce [animation-delay:300ms]" />
                </span>
                Checking Zega directory…
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 bg-white border-t border-forest/10">
            {!online && <p className="text-xs text-terra-700 mb-2">Travel Buddy requires an internet connection.</p>}
            <div className="flex gap-2 items-center">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && ask()}
                placeholder="Ask about hotels, local food, lakes…"
                className="flex-1 rounded-xl border border-forest/20 bg-ivory/60 px-3 py-2 text-sm focus:outline-none focus:border-forest"
              />
              <button
                onClick={() => ask()}
                disabled={busy || !online || !q.trim()}
                aria-label="Send message"
                className="rounded-xl bg-forest text-ivory p-2.5 hover:bg-forest-600 disabled:opacity-40 transition-colors"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
