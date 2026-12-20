'use client';
import Link from 'next/link';
import { useStore } from './Providers';
import OrderSummary from './OrderSummary';
import ProductVisual from './ProductVisual';
import { Minus, Plus } from './Icons';

export default function CartView() {
  const { lines, ready, money, setQty } = useStore();
  if (!ready) return <p className="py-20 text-center text-ivory/50">Loading…</p>;
  if (!lines.length) return (
    <div className="rounded-2xl border border-dashed border-ink-line px-6 py-20 text-center">
      <p className="font-display text-4xl">Your bag is empty.</p>
      <Link href="/shop" className="btn btn-solid mt-8">Shop fragrances</Link>
    </div>
  );
  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <ul className="divide-y divide-ink-line border-y border-ink-line">
        {lines.map((l) => (
          <li key={l.id + l.size} className="grid grid-cols-[96px_1fr] gap-5 py-6 sm:grid-cols-[120px_1fr_auto]">
            <Link href={`/product/${l.id}`} className="aspect-square overflow-hidden rounded-2xl"><ProductVisual product={l.product} w={300} /></Link>
            <div>
              <p className="eyebrow">{l.product.brand || 'Noor'}</p>
              <p className="font-display text-3xl leading-tight">{l.product.name}</p>
              <p className="mt-1 text-sm text-ivory/55">{l.size} · {money(l.price)} each</p>
              <div className="mt-4 inline-flex items-center rounded-full border border-ink-line">
                <button className="grid h-10 w-10 place-items-center" onClick={() => setQty(l.id, l.size, l.qty - 1)} aria-label={`Decrease ${l.product.name}`}><Minus width={15} height={15} /></button>
                <span className="min-w-7 text-center tabular-nums">{l.qty}</span>
                <button className="grid h-10 w-10 place-items-center disabled:opacity-30" disabled={l.qty >= Math.min(20, l.stock)} onClick={() => setQty(l.id, l.size, l.qty + 1)} aria-label={`Increase ${l.product.name}`}><Plus width={15} height={15} /></button>
              </div>
            </div>
            <p className="col-span-2 text-right text-lg font-semibold tabular-nums sm:col-span-1">{money(l.price * l.qty)}</p>
          </li>
        ))}
      </ul>
      <OrderSummary editable><Link href="/checkout" className="btn btn-solid mt-6 w-full">Continue to checkout</Link></OrderSummary>
    </div>
  );
}
