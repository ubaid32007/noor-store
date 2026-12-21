'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useStore } from './Providers';
import ProductVisual from './ProductVisual';
import { api } from '@/lib/api';

export function PromoBox() {
  const { promo, setPromo } = useStore();
  const [code, setCode] = useState(''), [msg, setMsg] = useState({ t: '', ok: false }), [busy, setBusy] = useState(false);
  const apply = async (e) => {
    e.preventDefault(); if (!code.trim()) return;
    setBusy(true);
    try { const r = await api('/api/promo', { method: 'POST', body: { code: code.trim() } }); setPromo({ code: r.code, percent: r.percent }); setMsg({ t: `${r.code} applied: ${r.percent}% off.`, ok: true }); setCode(''); }
    catch (er) { setPromo(null); setMsg({ t: er.message, ok: false }); }
    setBusy(false);
  };
  return (
    <div>
      <form onSubmit={apply} className="flex gap-2"><label className="sr-only" htmlFor="promo">Promo code</label>
        <input id="promo" className="input uppercase" placeholder="Promo code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
        <button className="btn btn-sm shrink-0" disabled={busy}>Apply</button></form>
      {promo && !msg.t && <p className="mt-2 text-sm text-gold">{promo.code} applied: {promo.percent}% off.</p>}
      {msg.t && <p role="status" className={`mt-2 text-sm ${msg.ok ? 'text-gold' : 'text-red-300'}`}>{msg.t}</p>}
    </div>
  );
}

export default function OrderSummary({ editable = false, children }) {
  const { lines, totals, money, setQty, settings, gift } = useStore();
  return (
    <aside className="h-fit rounded-3xl border border-ink-line bg-ink-2 p-6 sm:p-8">
      <h2 className="font-display text-3xl">Order summary</h2>
      <ul className="mt-5 divide-y divide-ink-line">
        {lines.map((l) => (
          <li key={l.id + l.size} className="grid grid-cols-[64px_1fr_auto] items-center gap-4 py-4">
            <div className="aspect-square overflow-hidden rounded-xl"><ProductVisual product={l.product} w={160} /></div>
            <div className="min-w-0"><p className="font-display text-xl leading-tight">{l.product.name}</p><p className="text-xs text-ivory/55">{l.size} × {l.qty}</p>
              {editable && <button className="mt-1 text-xs text-ivory/50 underline hover:text-gold" onClick={() => setQty(l.id, l.size, 0)}>Remove</button>}</div>
            <p className="text-sm font-semibold tabular-nums">{money(l.price * l.qty)}</p>
          </li>
        ))}
      </ul>
      <div className="mt-2 space-y-2 border-t border-ink-line pt-5 text-sm">
        <PromoBox />
        <div className="flex justify-between pt-3 text-ivory/70"><span>Subtotal</span><span className="tabular-nums">{money(totals.sub)}</span></div>
        {totals.disc > 0 && <div className="flex justify-between text-gold"><span>Promo</span><span className="tabular-nums">−{money(totals.disc)}</span></div>}
        <div className="flex justify-between text-ivory/70"><span>Delivery</span><span className="tabular-nums">{totals.ship ? money(totals.ship) : 'Free'}</span></div>
        {totals.giftFee > 0 && <div className="flex justify-between text-ivory/70"><span>Gift wrap</span><span className="tabular-nums">{money(totals.giftFee)}</span></div>}
        <div className="flex justify-between border-t border-ink-line pt-3 text-xl font-semibold"><span>Total</span><span className="tabular-nums">{money(totals.total)}</span></div>
        {settings.freeShippingOver > 0 && totals.ship > 0 && <p className="text-xs text-ivory/50">Free delivery over {money(settings.freeShippingOver)}.</p>}
      </div>
      {children}
    </aside>
  );
}
