import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import type { Listing } from '../lib/types2';
import { Card, Badge, UnverifiedBadge } from './ui';
import CatalogIllustration from './CatalogIllustration';
import { listingPhoto } from '../lib/catalogImages';
import { range } from '../lib/format';

export default function ListingCard({ l }: { l: Listing }) {
  const uploadedImg = l.listing_images?.find((i) => i.status === 'approved');
  const img = listingPhoto(l.slug, uploadedImg?.url, l.name);
  const price = l.price_min != null ? range(Number(l.price_min), Number(l.price_max ?? l.price_min)) : null;
  return (
    <Card className="overflow-hidden h-full hover:shadow-elevated hover:-translate-y-1 transition-all duration-300">
      <Link to={`/listing/${l.id}`} className="block group">
        <div className="h-36 bg-forest flex items-center justify-center relative overflow-hidden">
          {img
            ? <img src={img} alt={uploadedImg?.alt ?? l.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            : <CatalogIllustration kind={l.kind} category={l.category_id} />}
          <div className="absolute top-2 left-2"><UnverifiedBadge verified={l.verification_status === 'verified'} /></div>
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-semibold text-forest leading-tight">{l.name}</h3>
            {l.category_id && <Badge>{l.category_id}</Badge>}
          </div>
          <p className="text-sm text-ink/60 mt-1 line-clamp-2">{l.summary}</p>
          <div className="flex items-center gap-3 mt-2 text-xs text-ink/50">
            {price && <span className="inline-flex items-center gap-1"><MapPin size={12} /> {price} · {l.price_unit.replace('_', ' ')}</span>}
            {l.operational_status === 'newly_opened' && <Badge tone="green">New</Badge>}
          </div>
        </div>
      </Link>
    </Card>
  );
}
