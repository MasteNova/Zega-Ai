import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listListings } from '../lib/api2';
import { one } from '../lib/types2';
import { friendlyError } from '../lib/supabase';
import ListingCard from '../components/ListingCard';
import { PageTitle, Skeleton, ErrorState, EmptyState } from '../components/ui';
import clsx from 'clsx';

const TYPES = ['all', 'atm', 'bank', 'pharmacy', 'clinic', 'hospital', 'sim', 'police', 'tourist_police'];

export default function Essentials() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['listings', 'essential'], queryFn: () => listListings('essential') });
  const [type, setType] = useState('all');
  const filtered = (data ?? []).filter((l) => type === 'all' || one<any>(l.essential_details)?.service_type === type);
  return (
    <div>
      <PageTitle title="Tourist essentials" sub="Banks, ATMs, pharmacies, clinics, SIM shops and police. Verify hours locally." />
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {TYPES.map((t) => (
          <button key={t} onClick={() => setType(t)} className={clsx('shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border capitalize', type === t ? 'bg-forest text-ivory border-forest' : 'bg-white border-forest/20')}>{t.replace('_', ' ')}</button>
        ))}
      </div>
      {isLoading && <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-56" />)}</div>}
      {error && <ErrorState message={friendlyError(error)} onRetry={() => refetch()} />}
      {data && filtered.length === 0 && <EmptyState title="No essentials in this category" hint="Add verified services via Admin → Listings." />}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{filtered.map((l) => <ListingCard key={l.id} l={l} />)}</div>
    </div>
  );
}
