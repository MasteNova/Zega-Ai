import { Phone, MessageCircle, Navigation } from 'lucide-react';
import type { Listing } from '../lib/types2';
import { track } from '../lib/api2';
import { mapsLink } from '../lib/format';

export default function ContactActions({ l }: { l: Listing }) {
  const wa = l.whatsapp?.replace(/[^0-9]/g, '');
  return (
    <div className="flex flex-wrap gap-2">
      {l.phone && (
        <a href={`tel:${l.phone}`} onClick={() => track('call_click', l.id, l.city_id)}
          className="inline-flex items-center gap-2 rounded-lg bg-forest text-ivory px-4 py-2.5 text-sm font-semibold">
          <Phone size={15} /> Call
        </a>
      )}
      {wa && (
        <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" onClick={() => track('whatsapp_click', l.id, l.city_id)}
          className="inline-flex items-center gap-2 rounded-lg bg-gold text-ink px-4 py-2.5 text-sm font-semibold">
          <MessageCircle size={15} /> WhatsApp
        </a>
      )}
      <a href={mapsLink(l.lat, l.lng)} target="_blank" rel="noreferrer" onClick={() => track('directions_click', l.id, l.city_id)}
        className="inline-flex items-center gap-2 rounded-lg border border-forest/20 px-4 py-2.5 text-sm font-semibold text-forest">
        <Navigation size={15} /> Directions
      </a>
    </div>
  );
}
