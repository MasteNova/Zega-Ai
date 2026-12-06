import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { myClaims, submitClaim, myOwnedIds, myChanges, submitChange, listListings } from '../lib/api2';
import { friendlyError } from '../lib/supabase';
import { PageTitle, Card, Button, Input, Select, Textarea, Badge, EmptyState } from '../components/ui';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';
import { dateTime } from '../lib/format';

export default function OwnerPortal() {
  const { session } = useAuth();
  const toast = useToast();
  const uid = session?.user.id ?? '';
  const claims = useQuery({ queryKey: ['my-claims', uid], queryFn: () => myClaims(uid), enabled: Boolean(uid) });
  const owned = useQuery({ queryKey: ['my-owned', uid], queryFn: () => myOwnedIds(uid), enabled: Boolean(uid) });
  const changes = useQuery({ queryKey: ['my-changes', uid], queryFn: () => myChanges(uid), enabled: Boolean(uid) });
  const businesses = useQuery({ queryKey: ['listings', 'business'], queryFn: () => listListings('business') });

  const [claimListing, setClaimListing] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [evidence, setEvidence] = useState('');
  const [changeListing, setChangeListing] = useState('');
  const [diff, setDiff] = useState({ name: '', summary: '', phone: '', whatsapp: '', price_min: '', price_max: '' });

  if (!session) return <EmptyState title="Sign in to use the owner portal" hint="Claim a listing or propose updates." />;

  const doClaim = async () => {
    try { await submitClaim(uid, claimListing, role, phone, evidence); setClaimListing(''); setRole(''); setPhone(''); setEvidence(''); claims.refetch(); toast('Claim submitted. An admin will verify by phone.', 'success'); }
    catch (e) { toast(friendlyError(e), 'error'); }
  };
  const doChange = async () => {
    const clean: Record<string, unknown> = {};
    Object.entries(diff).forEach(([k, v]) => { if (v !== '') clean[k] = k.startsWith('price') ? Number(v) : v; });
    try { await submitChange(uid, changeListing, clean); changes.refetch(); toast('Update proposed. It publishes only after admin approval.', 'success'); }
    catch (e) { toast(friendlyError(e), 'error'); }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <PageTitle title="Business owner portal" sub="Propose changes; Zega admins verify before anything goes public." />
      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-forest">Claim a listing</h2>
        <Select label="Business" value={claimListing} onChange={(e) => setClaimListing(e.target.value)}>
          <option value="">Select…</option>{businesses.data?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </Select>
        <Input label="Your role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Owner / Manager" />
        <Input label="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Textarea label="Evidence / notes" rows={2} value={evidence} onChange={(e) => setEvidence(e.target.value)} />
        <Button disabled={!claimListing} onClick={doClaim}>Submit claim</Button>
        <div className="space-y-1 pt-2">
          {claims.data?.map((c) => <div key={c.id} className="text-sm flex gap-2 items-center"><Badge tone={c.status === 'approved' ? 'green' : c.status === 'pending' ? 'gold' : 'red'}>{c.status}</Badge><span className="text-ink/50">{dateTime(c.created_at)}</span></div>)}
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-forest">Propose an update</h2>
        {owned.data?.length === 0 && <p className="text-sm text-ink/50">No approved listings yet. Claim one first.</p>}
        <Select label="Your listing" value={changeListing} onChange={(e) => setChangeListing(e.target.value)}>
          <option value="">Select…</option>{businesses.data?.filter((b) => owned.data?.includes(b.id)).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </Select>
        <Input label="Name" value={diff.name} onChange={(e) => setDiff({ ...diff, name: e.target.value })} />
        <Textarea label="Summary" rows={2} value={diff.summary} onChange={(e) => setDiff({ ...diff, summary: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Phone" value={diff.phone} onChange={(e) => setDiff({ ...diff, phone: e.target.value })} />
          <Input label="WhatsApp" value={diff.whatsapp} onChange={(e) => setDiff({ ...diff, whatsapp: e.target.value })} />
          <Input label="Price min" type="number" value={diff.price_min} onChange={(e) => setDiff({ ...diff, price_min: e.target.value })} />
          <Input label="Price max" type="number" value={diff.price_max} onChange={(e) => setDiff({ ...diff, price_max: e.target.value })} />
        </div>
        <Button disabled={!changeListing} onClick={doChange}>Propose update</Button>
        <div className="space-y-1 pt-2">
          {changes.data?.map((c) => <div key={c.id} className="text-sm flex gap-2 items-center"><Badge tone={c.status === 'applied' ? 'green' : c.status === 'pending' ? 'gold' : 'red'}>{c.status}</Badge><span className="text-ink/50">{dateTime(c.created_at)}</span></div>)}
        </div>
      </Card>
    </div>
  );
}
