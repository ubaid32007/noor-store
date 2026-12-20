'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useStore } from './Providers';
import ProductVisual from './ProductVisual';
import { Close, Minus, Plus } from './Icons';
import { inStock } from '@/lib/util';

export default function CartDrawer() {
  const { drawer, closeCart, lines, totals, settings, money, setQty, products, quickAdd, toast } = useStore();
  useEffect(() => {
    if (!drawer) return;
    const k = (e) => e.key === 'Escape' && closeCart();
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [drawer, closeCart]);

  const set = products.find((p) => p.isSet && inStock(p));
  const showSet = set && lines.length > 0 && !lines.some((l) => l.id === set.id);
  const left = Math.max(0, settings.freeShippingOver - totals.after);

  return (
    <>
      {toast && <div role="status" className="fixed bottom-6 left-1/2 z-[70] max-w-[calc(100%-2rem)] -translate-x-1/2 animate-rise rounded-full bg-ivory px-6 py-3 text-sm font-semibold text-ivory-ink shadow-2xl">{toast}</div>}
      {drawer && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <button className="absolute inset-0 animate-fade bg-black/70 backdrop-blur-sm" onClick={closeCart} aria-label="Close bag" />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-[460px] animate-slide flex-col border-l border-ink-line bg-ink-2">
            <div className="flex items-center justify-between border-b border-ink-line px-6 py-5">
              <h2 className="font-display text-3xl">Your bag</h2>
              <button onClick={closeCart} className="grid h-10 w-10 place-items-center rounded-full border border-ink-line hover:border-gold" aria-label="Close"><Close width={18} height={18} /></button>
            </div>
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-start justify-center gap-5 px-6">
                <p className="font-display text-4xl">Nothing here yet.</p>
                <p className="text-ivory/60">Browse the collection and add a fragrance you like.</p>
                <Link href="/shop" onClick={closeCart} className="btn btn-solid">Shop fragrances</Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6">
                  {settings.freeShippingOver > 0 && (
                    <div className="py-4 text-sm text-ivory/70">
                      {left > 0 ? <>Add <b className="text-gold">{money(left)}</b> for free delivery.</> : <span className="text-gold">You have free delivery.</span>}
                      <div className="mt-2 h-1 overflow-hidden rounded bg-ink-line"><div className="h-full bg-gold transition-all" style={{ width: `${Math.min(100, (totals.after / settings.freeShippingOver) * 100)}%` }} /></div>
                    </div>
                  )}
                  <ul>
                    {lines.map((l) => (
                      <li key={l.id + l.size} className="grid grid-cols-[76px_1fr_auto] gap-4 border-t border-ink-line py-5">
                        <Link href={`/product/${l.id}`} onClick={closeCart} className="aspect-square overflow-hidden rounded-xl"><ProductVisual product={l.product} w={200} /></Link>
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wider2 text-gold">{l.product.brand || 'Noor'}</p>
                          <p className="font-display text-xl leading-tight">{l.product.name}</p>
                          <p className="text-xs text-ivory/55">{l.size}</p>
                          <div className="mt-2 inline-flex items-center rounded-full border border-ink-line">
                            <button className="grid h-8 w-8 place-items-center" onClick={() => setQty(l.id, l.size, l.qty - 1)} aria-label={`Decrease ${l.product.name}`}><Minus width={14} height={14} /></button>
                            <span className="min-w-6 text-center text-sm tabular-nums" aria-live="polite">{l.qty}</span>
                            <button className="grid h-8 w-8 place-items-center disabled:opacity-30" disabled={l.qty >= Math.min(20, l.stock)} onClick={() => setQty(l.id, l.size, l.qty + 1)} aria-label={`Increase ${l.product.name}`}><Plus width={14} height={14} /></button>
                          </div>
                        </div>
                        <div className="text-right"><p className="text-sm font-semibold tabular-nums">{money(l.price * l.qty)}</p>
                          <button className="mt-2 text-xs text-ivory/50 underline hover:text-gold" onClick={() => setQty(l.id, l.size, 0)}>Remove</button></div>
                      </li>
                    ))}
                  </ul>
                  {showSet && (
                    <div className="mb-5 grid grid-cols-[56px_1fr_auto] items-center gap-3 rounded-2xl border border-dashed border-gold/50 p-3">
                      <div className="aspect-square overflow-hidden rounded-lg"><ProductVisual product={set} w={160} /></div>
                      <div className="min-w-0"><p className="font-display text-lg leading-tight">{set.name}</p><p className="text-xs text-ivory/55">Try every Noor scent first</p></div>
                      <button className="btn btn-sm" onClick={() => quickAdd(set)}>Add</button>
                    </div>
                  )}
                </div>
                <div className="space-y-2 border-t border-ink-line px-6 py-5 text-sm">
                  <div className="flex justify-between text-ivory/70"><span>Subtotal</span><span className="tabular-nums">{money(totals.sub)}</span></div>
                  {totals.disc > 0 && <div className="flex justify-between text-gold"><span>Promo</span><span className="tabular-nums">−{money(totals.disc)}</span></div>}
                  <div className="flex justify-between text-ivory/70"><span>Delivery</span><span className="tabular-nums">{totals.ship ? money(totals.ship) : 'Free'}</span></div>
                  <div className="flex justify-between border-t border-ink-line pt-3 text-lg font-semibold"><span>Total</span><span className="tabular-nums">{money(totals.total)}</span></div>
                  <Link href="/checkout" onClick={closeCart} className="btn btn-solid mt-3 w-full">Checkout</Link>
                  <Link href="/cart" onClick={closeCart} className="block pt-2 text-center text-xs text-ivory/55 underline hover:text-gold">View full bag</Link>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
