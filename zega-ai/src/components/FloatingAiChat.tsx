import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, X, Send, ArrowRight, Bot } from 'lucide-react';
import {
  generateItinerary,
  listDestinations,
  listPhrases,
  listRoutes,
  setLastItinerary
} from '../lib/api';
import { useOnline } from '../state/online';

interface Msg {
  id: string;
  role: 'user' | 'bot';
  text: string;
  link?: { to: string; label: string };
}

const QUICK_PROMPTS = [
  'Plan 4h in Arba Minch',
  'Fair bajaj to Shecha?',
  'Say hello in Gamo',
  'Emergency 991 / SOS'
];

export default function FloatingAiChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const online = useOnline();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'welcome',
      role: 'bot',
      text: 'Selam! I’m Zega-AI. Ask me about Arba Minch spots, fair bajaj & boat fares, Gamo/Amharic phrases, or ask me to plan a quick trip.'
    }
  ]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking, open]);

  const reply = async (query: string): Promise<Omit<Msg, 'id' | 'role'>> => {
    const q = query.toLowerCase();

    if (q.includes('sos') || q.includes('emergency') || q.includes('police') || q.includes('ambulance')) {
      return {
        text: 'For immediate emergencies in Arba Minch: Police 991 · Ambulance 907. You can also send a GPS SOS alert to Zega responders.',
        link: { to: '/safety', label: 'Open Safety & SOS' }
      };
    }

    if (q.includes('fare') || q.includes('bajaj') || q.includes('boat') || q.includes('shecha') || q.includes('price')) {
      try {
        const routes = await listRoutes();
        const hit = routes.find(
          (r) =>
            q.includes(r.origin.toLowerCase()) ||
            q.includes(r.destination.toLowerCase()) ||
            q.includes(r.vehicle_type.toLowerCase())
        );
        if (hit && hit.fare_min != null && hit.fare_max != null) {
          return {
            text: `${hit.origin} → ${hit.destination} (${hit.vehicle_type}) is typically ${hit.fare_min}–${hit.fare_max} ETB.`,
            link: { to: '/fares', label: 'Check driver quote' }
          };
        }
      } catch {
        // Fallback to verified local estimates when backend/cache is unavailable
      }
      return {
        text: 'Typical local rates: Sikela ↔ Shecha bajaj is 50–80 ETB; Sikela → Lake Chamo is 150–250 ETB; shared Lake Chamo boat is ~1,500–2,500 ETB.',
        link: { to: '/fares', label: 'Open Fair-Price Checker' }
      };
    }

    if (q.includes('gamo') || q.includes('amharic') || q.includes('phrase') || q.includes('hello') || q.includes('say')) {
      try {
        const phrases = await listPhrases();
        const hit = phrases.find((p) => p.english.toLowerCase().includes('hello') || p.english.toLowerCase().includes('thank'));
        if (hit) {
          return {
            text: `"${hit.english}" — Amharic: ${hit.amharic ?? 'ሰላም'} · Gamo: ${hit.gamo ?? 'Saro / Galatays'}`,
            link: { to: '/phrases', label: 'Open Driver Phrasebook' }
          };
        }
      } catch {
        // Fallback to core trilingual greeting
      }
      return {
        text: 'Hello: Amharic "ሰላም (Selam)" · Gamo "Saro / Lo\'o" · Thank you: "Galatays" (Gamo) / "አመሰግናለሁ" (Amharic).',
        link: { to: '/phrases', label: 'Open Driver Phrasebook' }
      };
    }

    if (q.includes('plan') || q.includes('itinerary') || q.includes('trip') || q.includes('hour') || q.includes('day')) {
      try {
        const plan = await generateItinerary({
          city: 'Arba Minch',
          budgetEtb: 1500,
          hours: 4,
          startTime: '09:00',
          startLocation: 'Sikela',
          interests: ['nature', 'wildlife', 'culture'],
          groupSize: 1,
          travelStyle: 'balanced',
          transport: 'bajaj'
        });
        setLastItinerary(plan);
        const stopNames = plan.stops.map((s) => s.name).slice(0, 3).join(' → ');
        return {
          text: `I built a 4-hour Arba Minch plan (${plan.totals.totalMin}–${plan.totals.totalMax} ETB est.): ${stopNames}.`,
          link: { to: '/itinerary', label: 'View full itinerary' }
        };
      } catch {
        return {
          text: 'Try a 4-hour morning route: Forty Springs → Nech Sar Bridge of God → Lake Chamo boat dock (~1,500 ETB).',
          link: { to: '/planner', label: 'Customize in AI Planner' }
        };
      }
    }

    try {
      const dests = await listDestinations();
      const hit = dests.find((d) => q.includes(d.name.toLowerCase()) || (d.category_id && q.includes(d.category_id.toLowerCase())));
      if (hit) {
        return {
          text: `${hit.name}: ${hit.description ?? 'Verified Arba Minch spot'} (~${hit.visit_minutes} min).`,
          link: { to: `/destination/${hit.id}`, label: `View ${hit.name}` }
        };
      }
    } catch {
      // Offline / unconfigured fallback
    }

    return {
      text: 'Top Arba Minch highlights include Nech Sar National Park, Lake Chamo Crocodile Market, Forty Springs, and Dorze Village in the Gamo Highlands.',
      link: { to: '/explore', label: 'Explore all spots' }
    };
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || thinking) return;

    const userMsg: Msg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    const res = await reply(trimmed);
    setMessages((prev) => [...prev, { id: `b-${Date.now()}`, role: 'bot', ...res }]);
    setThinking(false);
  };

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-[1050] flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="Zega-AI Assistant"
          className="w-[calc(100vw-2rem)] sm:w-[370px] h-[460px] max-h-[72vh] bg-white rounded-2xl shadow-elevated border border-black/10 flex flex-col overflow-hidden animate-scale-in"
        >
          {/* Header */}
          <div className="bg-forest text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-mint text-ink flex items-center justify-center shadow-sm">
                <Bot size={16} />
              </span>
              <div>
                <p className="font-display font-bold text-sm leading-tight">Zega-AI Assistant</p>
                <p className="text-[10px] text-white/75 flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-mint' : 'bg-gold'}`} />
                  {online ? 'Arba Minch local guide' : 'Offline cached mode'}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-full hover:bg-white/15 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-ivory/60">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-up`}>
                <div
                  className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    m.role === 'user'
                      ? 'bg-forest text-white rounded-br-sm'
                      : 'bg-white text-ink border border-black/5 rounded-bl-sm'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.link && (
                    <Link
                      to={m.link.to}
                      onClick={() => setOpen(false)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-forest hover:underline"
                    >
                      {m.link.label} <ArrowRight size={11} />
                    </Link>
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex justify-start">
                <div className="bg-white border border-black/5 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-ink/50 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-forest/50 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-forest/50 animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-forest/50 animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-2 bg-white border-t border-black/5 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="shrink-0 rounded-full bg-mint-soft hover:bg-mint/40 text-forest px-2.5 py-1 text-[10px] font-semibold transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-black/5 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about fares, places, Gamo…"
              className="flex-1 min-w-0 rounded-full bg-ivory-dark px-3.5 py-2 text-xs text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-forest/25"
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              aria-label="Send message"
              className="w-8 h-8 rounded-full bg-forest text-white flex items-center justify-center hover:bg-forest-600 disabled:opacity-40 transition-colors shrink-0"
            >
              <Send size={13} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close Zega-AI chat' : 'Open Zega-AI chat'}
        className="group inline-flex items-center gap-2 rounded-full bg-forest text-white px-4 py-3 shadow-elevated hover:bg-forest-600 transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
      >
        <span className="w-6 h-6 rounded-full bg-mint text-ink flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
          {open ? <X size={14} /> : <Sparkles size={14} />}
        </span>
        <span className="text-xs font-bold tracking-tight pr-0.5">
          {open ? 'Close' : 'Ask Zega-AI'}
        </span>
      </button>
    </div>
  );
}
