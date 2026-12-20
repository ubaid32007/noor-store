'use client';
import { useState } from 'react';
import { useStore } from './Providers';
import { api } from '@/lib/api';

const FLOW = [['pending', 'Received'], ['confirmed', 'Confirmed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];

export default function TrackView() {
  const { money } = useStore();
  const [ref, setRef] = useState(''), [phone, setPhone] = useState(''), [err, setErr] = useState(''), [o, setO] = useState(null), [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setErr(''); setO(null);
    if (!ref.trim() || !phone.trim()) { setErr('Enter both your order number and phone number.'); return; }
    setBusy(true);
    try { setO(await api(`/api/track?ref=${encodeURIComponent(ref.trim())}&phone=${encodeURIComponent(phone.trim())}`)); } catch (er) { setErr(er.message); }
    setBusy(false);
  };
  const idx = o ? FLOW.findIndex((s) => s[0] === o.status) : -1;
  return (
    <div className="mx-auto max-w-2xl">
      <form onSubmit={go} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" noValidate>
        <div><label className="label" htmlFor="t-ref">Order number</label><input id="t-ref" className="input" placeholder="NP-123456" value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" /></div>
        <div><label className="label" htmlFor="t-phone">Phone used at checkout</label><input id="t-phone" type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <button className="btn btn-solid" disabled={busy}>{busy ? 'Checking…' : 'Track'}</button>
      </form>
      {err && <p role="alert" className="mt-4 rounded-xl border border-red-400/50 px-4 py-3 text-sm text-red-200">{err}</p>}
      {o && (
        <div className="mt-10 rounded-3xl border border-ink-line bg-ink-2 p-6 sm:p-8">
          <p className="font-display text-4xl tracking-widest text-gold">{o.ref}</p>
          {o.status === 'cancelled' ? <p className="mt-4 font-semibold">This order was cancelled.</p> : (
            <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Order progress">
              {FLOW.map(([k, label], i) => <li key={k} className={`text-xs ${i <= idx ? 'font-semibold text-ivory' : 'text-ivory/40'}`}><span className={`mb-2 block h-1.5 rounded-full ${i <= idx ? 'bg-gold' : 'bg-ink-line'}`} />{label}</li>)}
            </ol>
          )}
          <ul className="mt-6 divide-y divide-ink-line border-y border-ink-line text-sm">
            {o.items.map((i) => <li key={i.name + i.size} className="flex justify-between gap-4 py-3"><span>{i.name} · {i.size} × {i.qty}</span><span className="tabular-nums">{money(i.unit_price * i.qty)}</span></li>)}
          </ul>
          <p className="mt-4 flex justify-between font-semibold"><span>Total ({o.payment})</span><span className="tabular-nums">{money(o.total)}</span></p>
          <p className="mt-2 text-sm text-ivory/55">Payment: {o.paid ? 'received' : 'not yet received'}</p>
        </div>
      )}
    </div>
  );
}
