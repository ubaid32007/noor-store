'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useStore } from './Providers';
import ProductVisual from './ProductVisual';
import ProductCard from './ProductCard';
import { Crumbs, SectionHead } from './Section';
import { Heart, Minus, Plus } from './Icons';
import Stars from './Stars';
import { inStock } from '@/lib/util';

const Meter = ({ label, value, max }) => (
  <div><p className="label">{label}</p>
    <div className="flex gap-1" role="img" aria-label={`${label}: ${value} of ${max}`}>{Array.from({ length: max }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < value ? 'bg-gold' : 'bg-ink-line'}`} />)}</div></div>
);

export default function ProductDetail({ p, related, reviews }) {
  const { money, add, openCart, wish, toggleWish, notify, settings } = useStore();
  const firstOk = p.sizes.find((s) => s.stock > 0) || p.sizes[0];
  const [size, setSize] = useState(firstOk.label);
  const [qty, setQty] = useState(1);
  const s = p.sizes.find((x) => x.label === size) || firstOk;
  const out = !inStock(p), cap = Math.min(20, s.stock), brand = p.brand || 'Noor', on = wish.includes(p.id);
  const pick = (label) => { setSize(label); setQty(1); };

  const addToBag = () => { if (add(p.id, s.label, qty)) openCart(); };
  const tiers = [['Top', 'first 15 minutes', p.notes.top], ['Heart', 'the next few hours', p.notes.heart], ['Base', 'what lingers', p.notes.base]].filter((t) => t[2].length);

  return (
    <>
      <div className="wrap pt-8"><Crumbs items={[['/', 'Home'], ['/shop', 'Shop'], brand !== 'Noor' ? [`/brands/${brand.toLowerCase().replace(/[^\w]+/g, '-')}`, brand] : ['/collections/noor', 'Noor line'], [null, p.name]]} /></div>
      <section className="wrap grid gap-10 pb-24 pt-4 lg:grid-cols-2 lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="arch relative mx-auto aspect-[4/5] w-full max-w-[560px] overflow-hidden border border-gold/30 bg-ink-3 p-2">
            <div className="arch h-full w-full overflow-hidden"><ProductVisual product={p} w={1100} /></div>
          </div>
        </div>
        <div>
          <p className="eyebrow">{brand}{p.isSet ? ' · Sample set' : ` · ${p.family} · ${p.gender}`}</p>
          <h1 className="mt-3 text-[clamp(3rem,7vw,5.2rem)]">{p.name}</h1>
          {reviews?.count > 0 && <a href="#reviews-h" className="mt-4 inline-flex items-center gap-3 text-sm text-ivory/70 hover:text-gold"><Stars value={reviews.average} /><span>{reviews.average.toFixed(1)} · {reviews.count} {reviews.count === 1 ? 'review' : 'reviews'}</span></a>}
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/75">{p.description}</p>

          <p className="mt-8 font-display text-4xl tabular-nums">{money(s.price)}</p>
          <fieldset className="mt-6"><legend className="label">Size</legend>
            <div className="flex flex-wrap gap-3">
              {p.sizes.map((x) => (
                <button key={x.label} type="button" disabled={x.stock < 1} aria-pressed={x.label === size} onClick={() => pick(x.label)}
                  className={`min-h-[58px] rounded-2xl border px-6 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${x.label === size ? 'border-gold bg-gold/10' : 'border-ink-line hover:border-gold/60'}`}>
                  <span className="block text-sm font-semibold">{x.label}</span><span className="block text-xs tabular-nums text-ivory/55">{x.stock < 1 ? 'Sold out' : money(x.price)}</span>
                </button>
              ))}
            </div>
          </fieldset>
          {!out && s.stock > 0 && s.stock <= 5 && <p className="mt-3 text-sm text-gold">Only {s.stock} left in this size.</p>}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-ink-line">
              <button className="grid h-12 w-12 place-items-center disabled:opacity-30" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} aria-label="Decrease quantity"><Minus width={16} height={16} /></button>
              <output className="min-w-8 text-center font-semibold tabular-nums" aria-live="polite">{qty}</output>
              <button className="grid h-12 w-12 place-items-center disabled:opacity-30" disabled={qty >= cap} onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity"><Plus width={16} height={16} /></button>
            </div>
            <button className="btn btn-solid min-w-[200px] flex-1" disabled={out || s.stock < 1} onClick={addToBag}>{out ? 'Sold out' : s.stock < 1 ? 'Size sold out' : `Add to bag · ${money(s.price * qty)}`}</button>
            <button onClick={() => toggleWish(p.id)} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Save'} ${p.name} ${on ? 'from saved' : 'for later'}`} className={`grid h-[50px] w-[50px] place-items-center rounded-full border transition hover:border-gold ${on ? 'border-oxblood-soft text-oxblood-soft' : 'border-ink-line'}`}><Heart filled={on} /></button>
          </div>
          <ul className="mt-6 grid gap-3 rounded-2xl border border-ink-line p-5 text-sm text-ivory/70 sm:grid-cols-3">
            <li><span className="block text-[11px] font-semibold uppercase tracking-wider2 text-gold">Payment</span>Cash on delivery or bank transfer</li>
            <li><span className="block text-[11px] font-semibold uppercase tracking-wider2 text-gold">Shipping</span>{settings.currency} {settings.shippingFee.toLocaleString('en-US')}, free over {settings.currency} {settings.freeShippingOver.toLocaleString('en-US')}</li>
            <li><span className="block text-[11px] font-semibold uppercase tracking-wider2 text-gold">Tracking</span>Every order gets a number you can <Link href="/track" className="underline hover:text-gold">track</Link></li>
          </ul>

          <p className="mt-4 text-sm text-ivory/55"><Link href="/returns" className="underline hover:text-gold">Returns</Link> · <Link href="/authenticity" className="underline hover:text-gold">Authenticity promise</Link> · Gift wrapping available at checkout</p>

          {tiers.length > 0 && (
            <div className="mt-12">
              <h2 className="mb-4 text-3xl">Notes</h2>
              <dl className="overflow-hidden rounded-2xl border border-ink-line">
                {tiers.map(([name, when, notes], i) => (
                  <div key={name} className="grid gap-2 border-b border-ink-line p-5 last:border-0 sm:grid-cols-[130px_1fr]" style={{ background: `${p.color}${['10', '1c', '2c'][i]}` }}>
                    <dt><span className="text-xs font-semibold uppercase tracking-wider2">{name}</span><span className="block text-xs text-ivory/50">{when}</span></dt>
                    <dd className="flex flex-wrap gap-2">{notes.map((n) => <span key={n} className="rounded-full border border-ivory/20 px-3 py-1 text-sm">{n}</span>)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {!p.isSet && (
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              <Meter label="Strength" value={p.intensity} max={3} /><Meter label="Longevity" value={p.longevity} max={5} /><Meter label="Projection" value={p.projection} max={5} />
            </div>
          )}
          {p.occ.length > 0 && <p className="mt-8 text-sm text-ivory/60">Best for {p.occ.map((o) => (o === 'day' ? 'daytime' : 'evenings')).join(' and ')}.</p>}
        </div>
      </section>
      {!out && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-line bg-ink/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1"><p className="truncate font-display text-xl leading-tight">{p.name}</p><p className="text-xs tabular-nums text-ivory/60">{s.label} · {money(s.price)}</p></div>
            <button className="btn btn-solid shrink-0" disabled={s.stock < 1} onClick={addToBag}>Add to bag</button>
          </div>
        </div>
      )}
      {related.length > 0 && (
        <section className="border-t border-ink-line bg-ink-2"><div className="wrap py-20 pb-32 lg:pb-20">
          <SectionHead eyebrow="Continue" title="You may also" em="like" />
          <div className="grid grid-cols-1 gap-x-6 gap-y-14 min-[520px]:grid-cols-2 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </div></section>
      )}
    </>
  );
}
