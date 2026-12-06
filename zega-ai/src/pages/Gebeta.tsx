import { useQuery } from '@tanstack/react-query';
import { listListings, listDishes } from '../lib/api2';
import { friendlyError } from '../lib/supabase';
import ListingCard from '../components/ListingCard';
import { dishPhoto } from '../lib/catalogImages';
import { PageTitle, Card, Badge, Skeleton, ErrorState, EmptyState, UnverifiedBadge } from '../components/ui';
import { range } from '../lib/format';

export default function Gebeta() {
  const rests = useQuery({ queryKey: ['listings', 'business'], queryFn: () => listListings('business') });
  const dishes = useQuery({ queryKey: ['dishes'], queryFn: listDishes });
  const eateries = (rests.data ?? []).filter((l) => ['restaurant', 'juice', 'cafe'].includes(l.category_id ?? ''));
  return (
    <div className="space-y-6">
      <PageTitle title="Gebeta — local food & dining" sub="Traditional Gamo dishes, fresh fish, juice houses. Prices are approximate." />
      <section>
        <h2 className="font-display text-lg font-semibold text-forest mb-3">Where to eat</h2>
        {rests.isLoading && <Skeleton className="h-48" />}
        {rests.error && <ErrorState message={friendlyError(rests.error)} onRetry={() => rests.refetch()} />}
        {rests.data && eateries.length === 0 && <EmptyState title="No restaurants yet" hint="Add verified restaurants via Admin → Listings." />}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{eateries.map((l) => <ListingCard key={l.id} l={l} />)}</div>
      </section>
      <section>
        <h2 className="font-display text-lg font-semibold text-forest mb-3">Traditional dishes</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {dishes.data?.map((d) => {
            const photo = dishPhoto(d.name_en);
            return (
              <Card key={d.id} className="overflow-hidden">
                <div id={`dish-${d.id}`} className="h-36 bg-ivory-dark relative">
                  <img
                    src={photo ?? '/images/ethiopian-food-illustration.svg'}
                    alt={photo ? `${d.name_en} dish photo` : 'Illustration of a traditional Ethiopian meal, not a dish photo'}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  {!photo && <span className="absolute bottom-2 right-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] text-white">Illustration</span>}
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-forest">{d.name_en}{d.name_am ? ` · ${d.name_am}` : ''}</p>
                    <UnverifiedBadge verified={d.verification_status === 'verified'} />
                  </div>
                  {d.name_gamo && <p className="text-xs text-ink/50">Gamo: {d.name_gamo}</p>}
                  <p className="text-sm text-ink/70 mt-1">{d.description}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {d.dietary_tags.map((t) => <Badge key={t}>{t}</Badge>)}
                    {d.typical_price_min != null && <Badge tone="blue">{range(Number(d.typical_price_min), Number(d.typical_price_max ?? d.typical_price_min))}</Badge>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
