import { useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import clsx from 'clsx';
import { searchListings, track } from '../lib/api2';
import type { Kind, Listing } from '../lib/types2';
import { friendlyError } from '../lib/supabase';
import ListingCard from '../components/ListingCard';
import { PageTitle, Input, Skeleton, ErrorState, EmptyState, Button } from '../components/ui';

const KINDS: { id: Kind | null; label: string }[] = [
  { id: null, label: 'All' }, { id: 'attraction', label: 'Attractions' },
  { id: 'business', label: 'Hotels & food' }, { id: 'essential', label: 'Essentials' }
];

export default function Search() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind | null>(null);
  const [results, setResults] = useState<Listing[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const run = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await searchListings({ query: q, kind });
      setResults(r);
      track('search', null, null, { q, kind });
    } catch (e) { setErr(friendlyError(e)); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <PageTitle title="Search Zega" sub="One search across attractions, hotels, food and essential services." />
      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} placeholder="e.g. hotel, fish, pharmacy…" className="pl-9" />
        </div>
        <Button onClick={run} disabled={busy}>Search</Button>
      </div>
      <div className="flex gap-2 mb-4">
        {KINDS.map((k) => (
          <button key={k.label} onClick={() => setKind(k.id)} className={clsx('rounded-full px-3 py-1.5 text-xs font-medium border', kind === k.id ? 'bg-forest text-ivory border-forest' : 'bg-white border-forest/20')}>{k.label}</button>
        ))}
      </div>
      {busy && <Skeleton className="h-48" />}
      {err && <ErrorState message={err} onRetry={run} />}
      {results && results.length === 0 && <EmptyState title="No results" hint="Try a different term or category." />}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{results?.map((l) => <ListingCard key={l.id} l={l} />)}</div>
    </div>
  );
}
