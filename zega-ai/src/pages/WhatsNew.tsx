import { useQuery } from '@tanstack/react-query';
import { whatsNew } from '../lib/api2';
import { friendlyError } from '../lib/supabase';
import ListingCard from '../components/ListingCard';
import { PageTitle, Skeleton, ErrorState, EmptyState } from '../components/ui';

export default function WhatsNew() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['whats-new'], queryFn: whatsNew });
  return (
    <div>
      <PageTitle title="What's new" sub="Only verified, recently opened or upgraded places appear here." />
      {isLoading && <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-56" />)}</div>}
      {error && <ErrorState message={friendlyError(error)} onRetry={() => refetch()} />}
      {data && data.length === 0 && <EmptyState title="Nothing new yet" hint="New places appear after admin verification." />}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{data?.map((l) => <ListingCard key={l.id} l={l} />)}</div>
    </div>
  );
}
