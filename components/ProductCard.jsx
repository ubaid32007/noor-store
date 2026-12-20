'use client';
import Link from 'next/link';
import { useStore } from './Providers';
import ProductVisual from './ProductVisual';
import { Heart, Plus } from './Icons';
import { inStock, minPrice, totalStock } from '@/lib/util';

export default function ProductCard({ p, tone = 'dark' }) {
  const light = tone === 'light';
  const { money, wish, toggleWish, quickAdd } = useStore();
  const out = !inStock(p), left = totalStock(p), on = wish.includes(p.id);
  const brand = p.brand || 'Noor';
  return (
    <article className="group relative flex flex-col">
      <Link href={`/product/${p.id}`} className="relative block aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-2xl bg-ink-3" aria-label={`${brand !== 'Noor' ? brand + ' ' : ''}${p.name}`}>
        <div className="h-full w-full transition-transform duration-[900ms] ease-out group-hover:scale-[1.05]"><ProductVisual product={p} w={700} /></div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
        {(out || left <= 5 || p.isSet) && (
          <span className={`absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider2 ${out ? 'bg-ivory text-ivory-ink' : 'bg-ink/80 text-gold'}`}>
            {out ? 'Sold out' : p.isSet ? 'Sample set' : 'Few left'}
          </span>
        )}
      </Link>
      <button onClick={() => toggleWish(p.id)} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Save'} ${p.name} ${on ? 'from saved' : 'for later'}`}
        className={`absolute right-3 top-[18%] grid h-10 w-10 place-items-center rounded-full border border-ivory/25 bg-ink/50 backdrop-blur transition hover:border-gold ${on ? 'text-oxblood-soft' : 'text-ivory'}`}>
        <Heart filled={on} width={18} height={18} />
      </button>
      <div className="flex flex-1 flex-col px-1 pt-4">
        <p className={`text-[10px] font-semibold uppercase tracking-wider3 ${light ? 'text-oxblood' : 'text-gold'}`}>{brand}</p>
        <h3 className="mt-1 font-display text-[1.7rem] leading-tight"><Link href={`/product/${p.id}`} className={light ? 'hover:text-oxblood' : 'hover:text-gold'}>{p.name}</Link></h3>
        <p className={`mt-1 line-clamp-1 text-[13px] ${light ? 'text-ivory-ink/60' : 'text-ivory/55'}`}>{p.isSet ? 'One vial of every Noor fragrance' : [...p.notes.top.slice(0, 1), ...p.notes.heart.slice(0, 1), ...p.notes.base.slice(0, 1)].join(' · ')}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-sm font-semibold tabular-nums">{p.sizes.length > 1 && <span className={`mr-1.5 font-normal ${light ? 'text-ivory-ink/50' : 'text-ivory/45'}`}>from</span>}{money(minPrice(p))}</span>
          <button onClick={() => quickAdd(p)} disabled={out} className={`btn btn-sm gap-1.5 ${light ? 'btn-light' : ''}`} aria-label={`Add ${p.name} to bag`}><Plus width={15} height={15} />Add</button>
        </div>
      </div>
    </article>
  );
}
