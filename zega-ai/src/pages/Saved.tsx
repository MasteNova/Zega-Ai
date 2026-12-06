import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2, Cloud, Smartphone } from 'lucide-react';
import { listSaved, deleteSaved, listDestinations } from '../lib/api';
import { listSavedPlaces, toggleSave } from '../lib/api2';
import ItineraryView from '../components/ItineraryView';
import ListingCard from '../components/ListingCard';
import { PageTitle, Card, Button, EmptyState, Badge, Skeleton } from '../components/ui';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';
import { dateTime, range } from '../lib/format';
import { friendlyError } from '../lib/supabase';
import type { SavedItinerary } from '../types';

export default function Saved() {
  const { session } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState<SavedItinerary | null>(null);
  const saved = useQuery({ queryKey: ['saved', session?.user.id], queryFn: () => listSaved(session?.user.id ?? null) });
  const places = useQuery({ queryKey: ['saved-places', session?.user.id], queryFn: () => listSavedPlaces(session!.user.id), enabled: Boolean(session) });
  const { data: catalog = [] } = useQuery({ queryKey: ['destinations'], queryFn: listDestinations });

  const remove = async (s: SavedItinerary) => {
    try { await deleteSaved(s.id, s.cloud); if (open?.id === s.id) setOpen(null); qc.invalidateQueries({ queryKey: ['saved'] }); toast('Trip deleted.', 'info'); }
    catch (e) { toast(friendlyError(e), 'error'); }
  };
  const unsave = async (id: string) => {
    try { await toggleSave(session!.user.id, id, true); qc.invalidateQueries({ queryKey: ['saved-places'] }); toast('Removed.', 'info'); }
    catch (e) { toast(friendlyError(e), 'error'); }
  };

  if (open) return (
    <div className="max-w-3xl">
      <Button variant="ghost" className="mb-4" onClick={() => setOpen(null)}>← Back to saved</Button>
      <ItineraryView plan={open.payload} catalog={catalog} />
    </div>
  );

  return (
    <div className="max-w-3xl space-y-6">
      <PageTitle title="Saved" sub={session ? 'Trips and places synced to your account.' : 'Trips stored on this device. Sign in to save places.'} />
      <section>
        <h2 className="font-display text-lg font-semibold text-forest mb-3">Saved trips</h2>
        {saved.isLoading && <Skeleton className="h-24" />}
        {saved.data?.length === 0 && <EmptyState title="No saved trips" action={<Link to="/planner"><Button>Plan a trip</Button></Link>} />}
        <div className="space-y-3">
          {saved.data?.map((s) => (
            <Card key={s.id} className="p-4 flex items-center gap-3">
              <button className="flex-1 text-left" onClick={() => setOpen(s)}>
                <p className="font-semibold text-forest">{s.title}</p>
                <p className="text-xs text-ink/50 mt-0.5">{dateTime(s.created_at)} · {range(s.payload.totals.totalMin, s.payload.totals.totalMax)}</p>
                <div className="flex gap-2 mt-1.5"><Badge tone={s.payload.source === 'ai' ? 'green' : 'gold'}>{s.payload.source}</Badge><Badge>{s.cloud ? <><Cloud size={11} /> synced</> : <><Smartphone size={11} /> device</>}</Badge></div>
              </button>
              <button aria-label="Delete" onClick={() => remove(s)} className="p-2 text-ink/40 hover:text-terra-700"><Trash2 size={18} /></button>
            </Card>
          ))}
        </div>
      </section>
      {session && (
        <section>
          <h2 className="font-display text-lg font-semibold text-forest mb-3">Saved places</h2>
          {places.data?.length === 0 && <EmptyState title="No saved places" hint="Tap Save on any hotel, restaurant or attraction." />}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {places.data?.map((l) => (
              <div key={l.id} className="relative">
                <ListingCard l={l} />
                <button onClick={() => unsave(l.id)} aria-label="Remove saved place" className="absolute top-2 right-2 bg-white rounded-full p-1.5 shadow"><Trash2 size={14} className="text-terra-700" /></button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
