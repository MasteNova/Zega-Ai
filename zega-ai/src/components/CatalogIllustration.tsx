import { Landmark } from 'lucide-react';
import type { Kind } from '../lib/types2';

type Props = { kind: Kind; category: string | null; className?: string };

export default function CatalogIllustration({ kind, category, className = '' }: Props) {
  const isStay = kind === 'business' && ['hotel', 'lodge', 'resort'].includes(category ?? '');
  const isFood = kind === 'business' && ['restaurant', 'juice', 'cafe'].includes(category ?? '');
  if (!isStay && !isFood) return <Landmark size={36} className="text-ivory/40" aria-hidden="true" />;

  const src = isStay ? '/images/hotel-illustration.svg' : '/images/ethiopian-food-illustration.svg';
  const alt = isStay ? 'Illustration of a hilltop lodge, not a property photo' : 'Illustration of a traditional meal, not a dish photo';

  return (
    <>
      <img src={src} alt={alt} loading="lazy" className={`w-full h-full object-cover ${className}`} />
      <span className="absolute bottom-2 right-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] text-white">Illustration</span>
    </>
  );
}
