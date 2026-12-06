import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Star, Bookmark, Flag } from 'lucide-react';
import { getListing, listReviews, submitReview, submitReport, toggleSave, rememberSave, isSaved, track, listListings } from '../lib/api2';
import { one, type Listing } from '../lib/types2';
import { friendlyError } from '../lib/supabase';
import { Card, Badge, Button, Skeleton, ErrorState, UnverifiedBadge, PageTitle, Textarea, Select } from '../components/ui';
import ContactActions from '../components/ContactActions';
import DestinationMap from '../components/DestinationMap';
import ListingCard from '../components/ListingCard';
import CatalogIllustration from '../components/CatalogIllustration';
import { listingPhoto } from '../lib/catalogImages';
import { usePageSeo } from '../components/SeoHead';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';
import { range, dateTime } from '../lib/format';

export default function ListingDetail() {
  const { id = '' } = useParams();
  const { session } = useAuth();
  const toast = useToast();
  const { data: l, isLoading, error, refetch } = useQuery({ queryKey: ['listing', id], queryFn: () => getListing(id) });
  const reviews = useQuery({ queryKey: ['reviews', id], queryFn: () => listReviews(id), enabled: Boolean(id) });

  usePageSeo(
    l
      ? {
          title: `${l.name} — Arba Minch — Zega-AI`,
          description: l.summary ?? `View ${l.name} in Arba Minch on Zega-AI.`,
          keywords: `${l.name}, ${l.category_id ?? l.kind}, Arba Minch, Zega-AI`
        }
      : undefined
  );
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [reportType, setReportType] = useState('outdated_price');
  const [reportNote, setReportNote] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => { if (l) track('listing_view', l.id, l.city_id); }, [l?.id]);
  useEffect(() => { if (session && id) setSaved(isSaved(session.user.id, id)); }, [session?.user.id, id]);

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-48" /><Skeleton className="h-8 w-64" /><Skeleton className="h-32" /></div>;
  if (error || !l) return <ErrorState message={friendlyError(error)} onRetry={() => refetch()} />;

  const hotel = one<any>(l.hotel_details);
  const rest = one<any>(l.restaurant_details);
  const ess = one<any>(l.essential_details);
  const guide = one<any>(l.guide_details);
  const attr = one<any>(l.attraction_details);
  const uploadedImg = l.listing_images?.find((i) => i.status === 'approved');
  const img = listingPhoto(l.slug, uploadedImg?.url, l.name);

  const doSave = async () => {
    if (!session) { toast('Sign in to save places.', 'info'); return; }
    const next = !saved;
    try { await toggleSave(session.user.id, l.id, saved); rememberSave(session.user.id, l.id, next); setSaved(next); toast(next ? 'Saved.' : 'Removed.', 'success'); }
    catch (e) { toast(friendlyError(e), 'error'); }
  };
  const doReview = async () => {
    if (!session) { toast('Sign in to review.', 'info'); return; }
    try { await submitReview(session.user.id, l.id, rating, body); setBody(''); toast('Review submitted for moderation.', 'success'); }
    catch (e) { toast(friendlyError(e), 'error'); }
  };
  const doReport = async () => {
    try { await submitReport(l.id, reportType, reportNote); setReportNote(''); toast('Report sent. Thank you.', 'success'); }
    catch (e) { toast(friendlyError(e), 'error'); }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <div className="rounded-2xl overflow-hidden h-48 bg-forest flex items-center justify-center relative">
          {img
            ? <img src={img} alt={uploadedImg?.alt ?? l.name} className="w-full h-full object-cover" />
            : <CatalogIllustration kind={l.kind} category={l.category_id} />}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <PageTitle title={l.name} sub={l.summary ?? undefined} />
        <div className="mb-5 flex gap-2"><UnverifiedBadge verified={l.verification_status === 'verified'} />{l.category_id && <Badge>{l.category_id}</Badge>}</div>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <ContactActions l={l} />
        <Button variant="secondary" onClick={doSave}><Bookmark size={15} /> {saved ? 'Saved' : 'Save'}</Button>
        {l.price_min != null && <Badge tone="blue">{range(Number(l.price_min), Number(l.price_max ?? l.price_min))} · {l.price_unit.replace('_', ' ')}</Badge>}
      </div>

      {hotel && hotel.amenities?.length > 0 && <Card className="p-4"><p className="font-semibold text-forest mb-2">Amenities</p><div className="flex flex-wrap gap-2">{hotel.amenities.map((a: string) => <Badge key={a}>{a}</Badge>)}</div></Card>}
      {rest && <Card className="p-4 text-sm"><p className="font-semibold text-forest mb-1">Dining</p>{rest.cuisines?.length > 0 && <p>Cuisines: {rest.cuisines.join(', ')}</p>}{rest.dietary_tags?.length > 0 && <p>Dietary: {rest.dietary_tags.join(', ')}</p>}{rest.signature_note && <p className="text-ink/60 mt-1">{rest.signature_note}</p>}</Card>}
      {ess && <Card className="p-4 text-sm"><p className="font-semibold text-forest mb-1">Service</p><p className="capitalize">{ess.service_type}{ess.is_24h ? ' · Open 24h' : ''}</p>{ess.notes && <p className="text-ink/60">{ess.notes}</p>}</Card>}
      {guide && <Card className="p-4 text-sm"><p className="font-semibold text-forest mb-1">Guide</p>{guide.languages?.length > 0 && <p>Languages: {guide.languages.join(', ')}</p>}{guide.service_areas && <p>Areas: {guide.service_areas}</p>}</Card>}
      {attr && attr.safety_notes && <Card className="p-4 text-sm"><p className="font-semibold text-terra-700 mb-1">Safety</p><p className="text-ink/70">{attr.safety_notes}</p></Card>}

      <DestinationMap destinations={[{ id: l.id, slug: l.slug, name: l.name, city: '', category_id: l.category_id, description: l.summary, lat: l.lat, lng: l.lng, entry_fee_min: null, entry_fee_max: null, currency: l.currency, opening_hours: null, visit_minutes: 0, safety_notes: null, accessibility: null, local_tips: null, image_url: img, interests: [], is_verified: l.verification_status === 'verified', last_verified_at: l.last_verified_at, is_active: true }]} height="35vh" showLocate={false} />

      <Card className="p-4">
        <p className="font-semibold text-forest mb-2 flex items-center gap-2"><Star size={16} /> Reviews</p>
        {reviews.data?.length === 0 && <p className="text-sm text-ink/50">No approved reviews yet.</p>}
        <div className="space-y-2 mb-3">
          {reviews.data?.map((r) => (
            <div key={r.id} className="text-sm border-b border-forest/5 pb-2">
              <span className="text-gold">{'★'.repeat(r.rating)}</span>
              <p className="text-ink/70">{r.body}</p>
              <p className="text-xs text-ink/40">{dateTime(r.created_at)}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-2 items-center mb-2">
          <Select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="w-24">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
          </Select>
        </div>
        <Textarea rows={2} placeholder="Share your experience…" value={body} onChange={(e) => setBody(e.target.value)} />
        <Button className="mt-2" onClick={doReview}>Submit review</Button>
      </Card>

      <Card className="p-4">
        <p className="font-semibold text-forest mb-2 flex items-center gap-2"><Flag size={16} /> Report a problem</p>
        <Select value={reportType} onChange={(e) => setReportType(e.target.value)} className="mb-2">
          <option value="outdated_price">Outdated price</option><option value="wrong_location">Wrong location</option>
          <option value="closed">Closed / no longer operating</option><option value="other">Other</option>
        </Select>
        <Textarea rows={2} placeholder="Details…" value={reportNote} onChange={(e) => setReportNote(e.target.value)} />
        <Button variant="secondary" className="mt-2" onClick={doReport}>Send report</Button>
      </Card>

      <Nearby l={l} />
      <Link to="/portal" className="text-sm text-terra-700 underline">Own this business? Claim this listing →</Link>
    </div>
  );
}

function Nearby({ l }: { l: Listing }) {
  const { data } = useQuery({ queryKey: ['nearby', l.id], queryFn: () => listListings(l.kind) });
  const others = (data ?? []).filter((x) => x.id !== l.id).slice(0, 3);
  if (!others.length) return null;
  return (
    <div>
      <p className="font-semibold text-forest mb-2">Nearby / similar</p>
      <div className="grid sm:grid-cols-3 gap-3">{others.map((x) => <ListingCard key={x.id} l={x} />)}</div>
    </div>
  );
}
