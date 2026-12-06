import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  adminListings, adminSaveListing, adminSetListing, adminVerify, adminReviews, adminReports,
  adminClaims, adminChanges, reviewClaim, applyChange, moderateReview, moderateReport,
  analyticsDaily, topListings, staleListings, getCityBySlug
} from '../../lib/api2';
import {
  adminList as legacyList, adminUpsert as legacyUpsert,
  adminFeedback as legacyFeedback, moderateFeedback as legacyModerate, listAudit as legacyAudit
} from '../../lib/api';
import { friendlyError } from '../../lib/supabase';
import { one, type Kind, type Listing } from '../../lib/types2';
import { Button, Card, Input, Select, Textarea, Modal, Badge, Skeleton, ErrorState, PageTitle, UnverifiedBadge } from '../../components/ui';
import { useToast } from '../../state/toast';
import { useAuth } from '../../state/auth';
import { dateTime } from '../../lib/format';
import AdminSos from './AdminSos';

const TABS = ['overview', 'listings', 'community', 'portal', 'verification', 'analytics', 'fares', 'phrases', 'feedback', 'sos', 'audit'] as const;
type Tab = typeof TABS[number];

function ListingEditor({ row, onClose }: { row: Listing | null; onClose: () => void }) {
  const toast = useToast(); const qc = useQueryClient();
  const [kind, setKind] = useState<Kind>(row?.kind ?? 'business');
  const [f, setF] = useState<Record<string, any>>(row ?? { publication_status: 'draft', verification_status: 'unverified', is_active: true, price_unit: 'unknown', currency: 'ETB' });
  const [detail, setDetail] = useState<Record<string, any>>(one<any>(row?.hotel_details) ?? one<any>(row?.restaurant_details) ?? one<any>(row?.essential_details) ?? one<any>(row?.attraction_details) ?? {});
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF({ ...f, [k]: v });

  const save = async () => {
    setBusy(true);
    try {
      const cityId = f.city_id ?? (await getCityBySlug('arba-minch'))?.id;
      const common: Record<string, unknown> = {
        id: f.id, city_id: cityId, kind, category_id: f.category_id ?? null,
        slug: f.slug || f.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: f.name, summary: f.summary ?? null,
        lat: Number(f.lat), lng: Number(f.lng), price_min: f.price_min === '' ? null : Number(f.price_min),
        price_max: f.price_max === '' ? null : Number(f.price_max), price_unit: f.price_unit, currency: f.currency,
        phone: f.phone ?? null, whatsapp: f.whatsapp ?? null, publication_status: f.publication_status,
        operational_status: f.operational_status ?? 'unknown', verification_status: f.verification_status, is_active: f.is_active
      };
      let det: { table: string; row: Record<string, unknown> } | null = null;
      if (kind === 'essential') det = { table: 'essential_details', row: { service_type: detail.service_type ?? 'other', is_24h: Boolean(detail.is_24h), notes: detail.notes ?? null } };
      else if (kind === 'business') det = { table: detail.cuisines !== undefined || f.category_id === 'restaurant' ? 'restaurant_details' : 'hotel_details', row: detail };
      else det = { table: 'attraction_details', row: { visit_minutes: Number(detail.visit_minutes ?? 60), safety_notes: detail.safety_notes ?? null, local_tips: detail.local_tips ?? null, interests: detail.interests ?? [] } };
      await adminSaveListing(common, det);
      qc.invalidateQueries({ queryKey: ['admin-listings'] });
      toast('Listing saved.', 'success'); onClose();
    } catch (e) { toast(friendlyError(e), 'error'); }
    finally { setBusy(false); }
  };

  return (
    <Modal title={`${row ? 'Edit' : 'New'} listing`} onClose={onClose}>
      <div className="space-y-3">
        <Select label="Kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
          <option value="business">Business</option><option value="attraction">Attraction</option><option value="essential">Essential</option>
        </Select>
        <Input label="Name" value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} />
        <Input label="Category id" value={f.category_id ?? ''} onChange={(e) => set('category_id', e.target.value)} placeholder="hotel / restaurant / atm / nature…" />
        <Textarea label="Summary" rows={2} value={f.summary ?? ''} onChange={(e) => set('summary', e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Lat" type="number" value={f.lat ?? ''} onChange={(e) => set('lat', e.target.value)} />
          <Input label="Lng" type="number" value={f.lng ?? ''} onChange={(e) => set('lng', e.target.value)} />
          <Input label="Price min" type="number" value={f.price_min ?? ''} onChange={(e) => set('price_min', e.target.value)} />
          <Input label="Price max" type="number" value={f.price_max ?? ''} onChange={(e) => set('price_max', e.target.value)} />
          <Input label="Phone" value={f.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
          <Input label="WhatsApp" value={f.whatsapp ?? ''} onChange={(e) => set('whatsapp', e.target.value)} />
        </div>
        <Select label="Price unit" value={f.price_unit ?? 'unknown'} onChange={(e) => set('price_unit', e.target.value)}>
          {['unknown', 'per_night', 'per_meal', 'per_person', 'entry', 'per_trip', 'free'].map((u) => <option key={u} value={u}>{u}</option>)}
        </Select>
        <Select label="Publication" value={f.publication_status ?? 'draft'} onChange={(e) => set('publication_status', e.target.value)}>
          <option value="draft">draft</option><option value="published">published</option><option value="hidden">hidden</option>
        </Select>
        {kind === 'essential' && (
          <Select label="Service type" value={detail.service_type ?? 'other'} onChange={(e) => setDetail({ ...detail, service_type: e.target.value })}>
            {['atm', 'bank', 'pharmacy', 'clinic', 'hospital', 'sim', 'police', 'tourist_police', 'other'].map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        )}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(f.is_active)} onChange={(e) => set('is_active', e.target.checked)} /> Active</label>
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" disabled={busy || !f.name} onClick={save}>{busy ? 'Saving…' : 'Save'}</Button>
        </div>
      </div>
    </Modal>
  );
}

function ListingsTab() {
  const qc = useQueryClient(); const toast = useToast();
  const [kind, setKind] = useState<Kind | ''>('');
  const [editing, setEditing] = useState<Listing | null | undefined>(undefined);
  const q = useQuery({ queryKey: ['admin-listings', kind], queryFn: () => adminListings(kind || undefined) });
  const del = async (id: string) => { if (!confirm('Deactivate listing?')) return; try { await adminSetListing(id, { is_active: false }); qc.invalidateQueries({ queryKey: ['admin-listings'] }); } catch (e) { toast(friendlyError(e), 'error'); } };
  return (
    <div className="space-y-3">
      <div className="flex gap-2 items-center">
        <Button onClick={() => setEditing(null)}>+ New listing</Button>
        <Select value={kind} onChange={(e) => setKind(e.target.value as Kind | '')} className="w-40"><option value="">All kinds</option><option value="business">Business</option><option value="attraction">Attraction</option><option value="essential">Essential</option></Select>
      </div>
      {q.isLoading && <Skeleton className="h-48" />}
      {q.error && <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />}
      {q.data?.map((l) => (
        <Card key={l.id} className="p-3 flex items-center gap-3">
          <div className="flex-1 min-w-0"><p className="font-medium text-sm truncate">{l.name}</p>
            <div className="flex gap-2 mt-1"><Badge>{l.kind}</Badge><Badge>{l.category_id}</Badge><UnverifiedBadge verified={l.verification_status === 'verified'} /><Badge tone={l.publication_status === 'published' ? 'green' : 'neutral'}>{l.publication_status}</Badge></div></div>
          <Button variant="secondary" onClick={() => setEditing(l)}>Edit</Button>
          <Button variant="ghost" onClick={() => del(l.id)}>Hide</Button>
        </Card>
      ))}
      {editing !== undefined && <ListingEditor row={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
}

function CommunityTab() {
  const qc = useQueryClient(); const toast = useToast();
  const reviews = useQuery({ queryKey: ['admin-reviews'], queryFn: adminReviews });
  const reports = useQuery({ queryKey: ['admin-reports'], queryFn: adminReports });
  const act = async (fn: () => Promise<any>) => { try { await fn(); qc.invalidateQueries({ queryKey: ['admin-reviews'] }); qc.invalidateQueries({ queryKey: ['admin-reports'] }); } catch (e) { toast(friendlyError(e), 'error'); } };
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-forest">Reviews</h3>
      {reviews.data?.map((r) => (
        <Card key={r.id} className="p-3 text-sm"><Badge tone={r.status === 'pending' ? 'gold' : r.status === 'approved' ? 'green' : 'red'}>{r.status}</Badge> <span className="text-gold">{'★'.repeat(r.rating)}</span><p className="text-ink/70">{r.body}</p>
          {r.status === 'pending' && <div className="flex gap-2 mt-2"><Button onClick={() => act(() => moderateReview(r.id, 'approved'))}>Approve</Button><Button variant="secondary" onClick={() => act(() => moderateReview(r.id, 'rejected'))}>Reject</Button></div>}</Card>
      ))}
      <h3 className="font-semibold text-forest">Reports</h3>
      {reports.data?.map((r) => (
        <Card key={r.id} className="p-3 text-sm"><Badge>{r.report_type}</Badge> <Badge tone={r.status === 'pending' ? 'gold' : 'green'}>{r.status}</Badge><p className="text-ink/70">{r.note}</p>
          {r.status === 'pending' && <div className="flex gap-2 mt-2"><Button onClick={() => act(() => moderateReport(r.id, 'resolved'))}>Resolve</Button><Button variant="secondary" onClick={() => act(() => moderateReport(r.id, 'dismissed'))}>Dismiss</Button></div>}</Card>
      ))}
    </div>
  );
}

function PortalTab() {
  const qc = useQueryClient(); const toast = useToast();
  const claims = useQuery({ queryKey: ['admin-claims'], queryFn: adminClaims });
  const changes = useQuery({ queryKey: ['admin-changes'], queryFn: adminChanges });
  const act = async (fn: () => Promise<any>) => { try { await fn(); qc.invalidateQueries({ queryKey: ['admin-claims'] }); qc.invalidateQueries({ queryKey: ['admin-changes'] }); toast('Done.', 'success'); } catch (e) { toast(friendlyError(e), 'error'); } };
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-forest">Ownership claims (verify by phone before approving)</h3>
      {claims.data?.map((c) => (
        <Card key={c.id} className="p-3 text-sm"><Badge tone={c.status === 'pending' ? 'gold' : c.status === 'approved' ? 'green' : 'red'}>{c.status}</Badge> <span>{c.business_role} · {c.contact_phone}</span><p className="text-ink/60">{c.listing_id}</p>
          {c.status === 'pending' && <div className="flex gap-2 mt-2"><Button onClick={() => act(() => reviewClaim(c.id, true))}>Approve</Button><Button variant="secondary" onClick={() => act(() => reviewClaim(c.id, false))}>Reject</Button></div>}</Card>
      ))}
      <h3 className="font-semibold text-forest">Change requests</h3>
      {changes.data?.map((c) => (
        <Card key={c.id} className="p-3 text-sm"><Badge tone={c.status === 'pending' ? 'gold' : c.status === 'applied' ? 'green' : 'red'}>{c.status}</Badge><pre className="text-xs text-ink/60 overflow-x-auto">{JSON.stringify(c.diff)}</pre>
          {c.status === 'pending' && <div className="flex gap-2 mt-2"><Button onClick={() => act(() => applyChange(c.id, true, ''))}>Apply</Button><Button variant="secondary" onClick={() => act(() => applyChange(c.id, false, ''))}>Reject</Button></div>}</Card>
      ))}
    </div>
  );
}

function VerificationTab() {
  const qc = useQueryClient(); const toast = useToast();
  const q = useQuery({ queryKey: ['stale'], queryFn: staleListings });
  const verify = async (id: string) => { try { await adminVerify(id); qc.invalidateQueries({ queryKey: ['stale'] }); toast('Marked verified.', 'success'); } catch (e) { toast(friendlyError(e), 'error'); } };
  return (
    <div className="space-y-3">
      <p className="text-xs text-ink/50">Published listings that are unverified or older than 180 days.</p>
      {q.data?.map((l) => (
        <Card key={l.id} className="p-3 flex items-center gap-3 text-sm"><div className="flex-1"><p className="font-medium">{l.name}</p><p className="text-xs text-ink/50">{l.verification_status} · {l.last_verified_at ? dateTime(l.last_verified_at) : 'never'}</p></div>
          <Button onClick={() => verify(l.id)}>Mark verified</Button></Card>
      ))}
    </div>
  );
}

function AnalyticsTab() {
  const daily = useQuery({ queryKey: ['analytics-daily'], queryFn: analyticsDaily });
  const top = useQuery({ queryKey: ['top-listings'], queryFn: topListings });
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-forest">Top listings</h3>
      {top.data?.map((t) => (
        <Card key={t.id} className="p-3 text-sm flex gap-4"><span className="flex-1 font-medium">{t.name}</span><span>{t.views} views</span><span>{t.whatsapp} WhatsApp</span><span>{t.calls} calls</span></Card>
      ))}
      <h3 className="font-semibold text-forest">Daily events</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {daily.data?.slice(0, 12).map((d, i) => <Card key={i} className="p-3 text-xs"><p className="font-semibold">{d.n}</p><p className="text-ink/50">{d.event_type}</p><p className="text-ink/40">{d.day}</p></Card>)}
      </div>
    </div>
  );
}

const LEGACY_FIELDS: Record<string, { key: string; label: string; type: string }[]> = {
  transport_routes: [{ key: 'origin', label: 'Origin', type: 'text' }, { key: 'destination', label: 'Destination', type: 'text' }, { key: 'vehicle_type', label: 'Vehicle', type: 'text' }, { key: 'fare_min', label: 'Fare min', type: 'number' }, { key: 'fare_max', label: 'Fare max', type: 'number' }, { key: 'confidence', label: 'Confidence', type: 'text' }, { key: 'is_verified', label: 'Verified', type: 'checkbox' }],
  phrases: [{ key: 'category', label: 'Category', type: 'text' }, { key: 'english', label: 'English', type: 'text' }, { key: 'amharic', label: 'Amharic', type: 'text' }, { key: 'gamo', label: 'Gamo', type: 'text' }, { key: 'verification_status', label: 'Verification', type: 'text' }]
};
function LegacyTab({ table }: { table: 'transport_routes' | 'phrases' }) {
  const qc = useQueryClient(); const toast = useToast();
  const [editing, setEditing] = useState<any>(undefined);
  const q = useQuery({ queryKey: ['legacy', table], queryFn: () => legacyList(table) });
  const save = async (row: any) => { try { await legacyUpsert(table, row); qc.invalidateQueries({ queryKey: ['legacy', table] }); setEditing(undefined); toast('Saved.', 'success'); } catch (e) { toast(friendlyError(e), 'error'); } };
  return (
    <div className="space-y-3">
      <Button onClick={() => setEditing({})}>+ New</Button>
      {q.data?.map((r: any) => (
        <Card key={r.id} className="p-3 flex items-center gap-3 text-sm"><span className="flex-1">{r.origin ? `${r.origin} → ${r.destination}` : r.english}</span><Button variant="secondary" onClick={() => setEditing(r)}>Edit</Button></Card>
      ))}
      {editing !== undefined && (
        <Modal title={`Edit ${table}`} onClose={() => setEditing(undefined)}>
          <LegacyForm fields={LEGACY_FIELDS[table]} row={editing} onSave={save} />
        </Modal>
      )}
    </div>
  );
}
function LegacyForm({ fields, row, onSave }: { fields: any[]; row: any; onSave: (r: any) => void }) {
  const [f, setF] = useState(row);
  return (
    <div className="space-y-3">
      {fields.map((fl) => fl.type === 'checkbox'
        ? <label key={fl.key} className="flex gap-2 text-sm"><input type="checkbox" checked={Boolean(f[fl.key])} onChange={(e) => setF({ ...f, [fl.key]: e.target.checked })} /> {fl.label}</label>
        : <Input key={fl.key} label={fl.label} type={fl.type} value={f[fl.key] ?? ''} onChange={(e) => setF({ ...f, [fl.key]: fl.type === 'number' ? Number(e.target.value) : e.target.value })} />)}
      <Button onClick={() => onSave(f)}>Save</Button>
    </div>
  );
}
function FeedbackTab() {
  const qc = useQueryClient(); const toast = useToast();
  const q = useQuery({ queryKey: ['admin-feedback'], queryFn: legacyFeedback });
  const act = async (id: string, s: 'approved' | 'rejected') => { try { await legacyModerate(id, s); qc.invalidateQueries({ queryKey: ['admin-feedback'] }); } catch (e) { toast(friendlyError(e), 'error'); } };
  return <div className="space-y-3">{q.data?.map((fb) => <Card key={fb.id} className="p-3 text-sm"><Badge tone={fb.status === 'pending' ? 'gold' : 'green'}>{fb.status}</Badge> {fb.quoted_price} ETB{fb.status === 'pending' && <div className="flex gap-2 mt-2"><Button onClick={() => act(fb.id, 'approved')}>Approve</Button><Button variant="secondary" onClick={() => act(fb.id, 'rejected')}>Reject</Button></div>}</Card>)}</div>;
}
function AuditTab() {
  const q = useQuery({ queryKey: ['audit'], queryFn: legacyAudit });
  return <div className="space-y-2">{q.data?.map((l) => <Card key={l.id} className="p-3 text-xs flex gap-2"><Badge>{l.action}</Badge><span>{l.table_name}</span><span className="text-ink/40 ml-auto">{dateTime(l.created_at)}</span></Card>)}</div>;
}
function Overview() {
  const l = useQuery({ queryKey: ['admin-listings', ''], queryFn: () => adminListings() });
  const stats = [{ label: 'Listings', value: l.data?.length }, { label: 'Published', value: l.data?.filter((x) => x.publication_status === 'published').length }, { label: 'Verified', value: l.data?.filter((x) => x.verification_status === 'verified').length }];
  return <div className="grid grid-cols-3 gap-3">{stats.map((s) => <Card key={s.label} className="p-4"><p className="text-2xl font-display font-bold text-forest">{s.value ?? '…'}</p><p className="text-xs text-ink/50">{s.label}</p></Card>)}</div>;
}

export default function AdminPage() {
  const [params, setParams] = useSearchParams();
  const { profile } = useAuth();
  const tab = (params.get('tab') as Tab) || 'overview';
  const isAdmin = profile?.role === 'admin';
  const visible = TABS.filter((t) => isAdmin || t === 'overview' || t === 'sos');
  return (
    <div>
      <PageTitle title="Admin dashboard" sub={`Role: ${profile?.role}. Writes are RLS-enforced and audit-logged.`} />
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {visible.map((tb) => <button key={tb} onClick={() => setParams({ tab: tb })} className={clsx('shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border capitalize', tab === tb ? 'bg-forest text-ivory border-forest' : 'bg-white border-forest/20')}>{tb}</button>)}
      </div>
      {!isAdmin && tab !== 'sos' && tab !== 'overview' ? <ErrorState message="Admin role required." />
        : tab === 'overview' ? <Overview />
        : tab === 'listings' ? <ListingsTab />
        : tab === 'community' ? <CommunityTab />
        : tab === 'portal' ? <PortalTab />
        : tab === 'verification' ? <VerificationTab />
        : tab === 'analytics' ? <AnalyticsTab />
        : tab === 'fares' ? <LegacyTab table="transport_routes" />
        : tab === 'phrases' ? <LegacyTab table="phrases" />
        : tab === 'feedback' ? <FeedbackTab />
        : tab === 'sos' ? <AdminSos />
        : <AuditTab />}
    </div>
  );
}
