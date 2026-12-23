'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from './Providers';
import OrderSummary from './OrderSummary';
import { api } from '@/lib/api';
import { Check } from './Icons';

const rules = {
  name: [(v) => v.length < 2, 'Enter your full name.'],
  phone: [(v) => !/^[+0-9][0-9\s\-]{8,}$/.test(v), 'Enter a phone number with at least 9 digits.'],
  email: [(v) => v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'Enter a valid email or leave it empty.'],
  addr: [(v) => v.length < 6, 'Enter your full delivery address.'],
  city: [(v) => v.length < 2, 'Enter your city.']
};

export default function CheckoutView() {
  const { lines, totals, promo, money, ready, clearCart, settings, gift, setGift } = useStore();
  const router = useRouter();
  const [f, setF] = useState({ name: '', phone: '', email: '', addr: '', city: '', notes: '', website: '' });
  const [pay, setPay] = useState('Cash on delivery');
  const [errs, setErrs] = useState({}), [formErr, setFormErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(null);
  const on = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  if (done) {
    const wa = done.whatsapp ? `https://wa.me/${encodeURIComponent(done.whatsapp)}?text=${encodeURIComponent(`Hello, I placed order ${done.ref}.`)}` : '';
    return (
      <div className="mx-auto max-w-2xl py-6">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-gold text-on-gold"><Check width={28} height={28} /></span>
        <p className="eyebrow mt-8">Order received</p>
        <h2 className="mt-2 text-5xl">Thank you, {done.first}</h2>
        <p className="mt-4 font-display text-4xl tracking-widest text-gold">{done.ref}</p>
        <ul className="mt-6 space-y-1 text-ivory/70">{done.items.map((i) => <li key={i.name + i.size}>{i.name} · {i.size} × {i.qty}</li>)}</ul>
        <p className="mt-4 text-lg"><strong>Total {money(done.total)}</strong> · {done.payment}</p>
        {done.bankDetails && <pre className="mt-5 whitespace-pre-wrap rounded-2xl border border-ink-line bg-ink-2 p-5 font-sans text-sm">{done.bankDetails}</pre>}
        <p className="mt-5 text-ivory/60">Delivering to {done.address}. We will confirm your order shortly. Keep your order number to track it.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {wa && <a className="btn" href={wa} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>}
          <Link className="btn" href="/track">Track this order</Link>
          <Link className="btn btn-solid" href="/shop">Continue shopping</Link>
        </div>
      </div>
    );
  }
  if (!ready) return <p className="py-20 text-center text-ivory/50">Loading…</p>;
  if (!lines.length) return (
    <div className="rounded-2xl border border-dashed border-ink-line px-6 py-20 text-center"><p className="font-display text-4xl">Your bag is empty.</p><Link href="/shop" className="btn btn-solid mt-8">Shop fragrances</Link></div>
  );

  const submit = async (e) => {
    e.preventDefault();
    const e2 = {}; for (const [k, [bad, msg]] of Object.entries(rules)) if (bad(f[k].trim())) e2[k] = msg;
    setErrs(e2); if (Object.keys(e2).length) { document.getElementById(`f-${Object.keys(e2)[0]}`)?.focus(); return; }
    setFormErr(''); setBusy(true);
    const snapshot = lines.map((l) => ({ name: l.product.name, size: l.size, qty: l.qty }));
    try {
      const r = await api('/api/orders', { method: 'POST', body: {
        items: lines.map((l) => ({ id: l.id, size: l.size, qty: l.qty })),
        customer: { name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim(), address: f.addr.trim(), city: f.city.trim(), notes: f.notes.trim() },
        payment: pay, promo: promo ? promo.code : '', giftWrap: gift.wrap, giftNote: gift.wrap ? gift.note.trim() : '', website: f.website } });
      setDone({ ...r, first: f.name.trim().split(/\s+/)[0], items: snapshot, address: `${f.addr.trim()}, ${f.city.trim()}` });
      clearCart(); router.refresh(); window.scrollTo({ top: 0 });
    } catch (er) {
      setBusy(false); setFormErr(er.message);
      if (er.status === 409) router.refresh();
    }
  };

  const Field = ({ id, label, type = 'text', auto, ...rest }) => (
    <div><label className="label" htmlFor={`f-${id}`}>{label}</label>
      <input id={`f-${id}`} type={type} className="input" autoComplete={auto} value={f[id]} onChange={on(id)} aria-invalid={!!errs[id]} aria-describedby={errs[id] ? `e-${id}` : undefined} {...rest} />
      {errs[id] && <p id={`e-${id}`} className="mt-1.5 text-sm text-red-300">{errs[id]}</p>}</div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-6">
        <h2 className="text-4xl">Delivery details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {Field({ id: 'name', label: 'Full name', auto: 'name' })}
          {Field({ id: 'phone', label: 'Phone', type: 'tel', auto: 'tel', inputMode: 'tel', placeholder: '03xx xxxxxxx' })}
        </div>
        {Field({ id: 'email', label: 'Email (optional)', type: 'email', auto: 'email' })}
        {Field({ id: 'addr', label: 'Address', auto: 'street-address' })}
        <div className="grid gap-5 sm:grid-cols-2">{Field({ id: 'city', label: 'City', auto: 'address-level2' })}</div>
        <div><label className="label" htmlFor="f-notes">Order notes (optional)</label><textarea id="f-notes" className="input min-h-[90px] py-3" value={f.notes} onChange={on('notes')} /></div>
        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={on('website')} /></label></div>
        <div className={`rounded-2xl border p-5 transition ${gift.wrap ? 'border-gold bg-gold/10' : 'border-ink-line'}`}>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-1 accent-[#C9A24A]" checked={gift.wrap} onChange={(e) => setGift((g) => ({ ...g, wrap: e.target.checked }))} />
            <span><b className="block text-sm">This is a gift</b><span className="text-xs text-ivory/55">Gift wrapping with a handwritten card{settings.giftWrapFee > 0 ? `, ${money(settings.giftWrapFee)}` : ', free'}. Prices are not included in the parcel.</span></span>
          </label>
          {gift.wrap && (
            <div className="mt-4"><label className="label" htmlFor="f-gift">Message for the card (optional)</label>
              <textarea id="f-gift" className="input min-h-[80px] py-3" maxLength={200} value={gift.note} onChange={(e) => setGift((g) => ({ ...g, note: e.target.value }))} />
              <p className="mt-1 text-right text-xs text-ivory/40">{gift.note.length}/200</p></div>
          )}
        </div>
        <fieldset><legend className="label">Payment</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {[['Cash on delivery', 'Pay when it arrives.'], ['Bank transfer', 'Details are shown after you order.']].map(([v, d]) => (
              <label key={v} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 transition ${pay === v ? 'border-gold bg-gold/10' : 'border-ink-line hover:border-gold/50'}`}>
                <input type="radio" name="pay" className="mt-1 accent-[#C9A24A]" checked={pay === v} onChange={() => setPay(v)} /><span><b className="block text-sm">{v}</b><span className="text-xs text-ivory/55">{d}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <OrderSummary>
        {formErr && <p role="alert" className="mt-5 rounded-xl border border-red-400/50 px-4 py-3 text-sm text-red-200">{formErr}</p>}
        <p className="mt-5 text-center text-xs text-ivory/50">By placing your order you agree to our <Link href="/terms" className="underline hover:text-gold">terms of sale</Link> and <Link href="/privacy" className="underline hover:text-gold">privacy policy</Link>.</p>
        <button type="submit" className="btn btn-solid mt-3 w-full" disabled={busy}>{busy ? 'Placing order…' : `Place order · ${money(totals.total)}`}</button>
        <p className="mt-3 text-center text-xs text-ivory/45">By ordering you agree to our <Link href="/delivery" className="underline">delivery terms</Link>.</p>
      </OrderSummary>
    </form>
  );
}
