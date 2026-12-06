import { Link } from 'react-router-dom';
import { MapPin, Clock, Mountain, ArrowRight } from 'lucide-react';
import type { Destination } from '../types';
import { Card, Badge, UnverifiedBadge } from './ui';
import { range } from '../lib/format';

export default function DestinationCard({ d }: { d: Destination }) {
  return (
    <Link to={`/destination/${d.id}`} className="block group">
      <Card className="overflow-hidden h-full flex flex-col hover:shadow-elevated hover:-translate-y-1 transition-all duration-300">
        <div className="h-44 bg-forest flex items-center justify-center relative overflow-hidden">
          {d.image_url
            ? <img src={d.image_url} alt={d.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            : <Mountain size={40} className="text-white/40" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          <div className="absolute top-2.5 left-2.5"><UnverifiedBadge verified={d.is_verified} /></div>
        </div>
        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-bold text-forest leading-tight">{d.name}</h3>
            {d.category_id && <Badge>{d.category_id}</Badge>}
          </div>
          <p className="text-xs text-ink/60 mt-1.5 line-clamp-2 flex-1">{d.description}</p>
          <div className="flex items-center justify-between gap-2 mt-4 pt-2 border-t border-forest/5 text-xs text-ink/60">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1"><Clock size={12} /> {d.visit_minutes}m</span>
              {d.entry_fee_min != null && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-forest">
                  <MapPin size={12} /> {range(Number(d.entry_fee_min), Number(d.entry_fee_max ?? d.entry_fee_min))}
                </span>
              )}
            </div>
            <span className="w-6 h-6 rounded-full bg-ivory-dark text-forest flex items-center justify-center group-hover:bg-forest group-hover:text-white transition-colors duration-200">
              <ArrowRight size={12} />
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
