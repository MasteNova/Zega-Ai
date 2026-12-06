import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listListings } from '../lib/api2';
import { one } from '../lib/types2';
import { friendlyError } from '../lib/supabase';
import ListingCard from '../components/ListingCard';
import { PageTitle, Skeleton, ErrorState, EmptyState, Input, Select } from '../components/ui';

const AMENITIES = ['wifi', 'parking', 'restaurant', 'hot_water', 'ac', 'pool', 'laundry'];

export default function Hotels() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['listings', 'business'], queryFn: () => listListings('business') });
  const [maxPrice, setMaxPrice] = useState('');
  const [amenity, setAmenity] = useState('');
  const stays = useMemo(() => (data ?? []).filter((l) => ['hotel', 'lodge', 'resort'].includes(l.category_id ?? '')), [data]);
  const filtered = stays.filter((l) => {
    if (maxPrice && (l.price_max ?? l.price_min ?? Infinity) > Number(maxPrice)) return false;
    if (amenity && !(one<any>(l.hotel_details)?.amenities ?? []).includes(amenity)) return false;
    return true;
  });
  return (
    <div>
      <PageTitle title="Hotels, lodges & resorts" sub="Approximate nightly ranges — confirm with the property. Unverified entries are badged." />
      <div className="flex gap-3 mb-4">
        <Input label="Max price (ETB/night)" type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="w-44" />
        <Select label="Amenity" value={amenity} onChange={(e) => setAmenity(e.target.value)} className="w-44">
          <option value="">Any</option>{AMENITIES.map((a) => <option key={a} value={a}>{a}</option>)}
        </Select>
      </div>
      {isLoading && <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-56" />)}</div>}
      {error && <ErrorState message={friendlyError(error)} onRetry={() => refetch()} />}
      {data && filtered.length === 0 && <EmptyState title="No stays match" hint="Add verified hotels via Admin → Listings." />}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{filtered.map((l) => <ListingCard key={l.id} l={l} />)}</div>
    </div>
  );
}
