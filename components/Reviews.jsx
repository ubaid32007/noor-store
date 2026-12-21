'use client';
import { useState } from 'react';
import Stars from './Stars';
import { api } from '@/lib/api';

const fmt = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };

export default function Reviews({ productId, productName, initial }) {
  const [open, setOpen] = useState(false), [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const [rating, setRating] = useState(0);
  const [f, setF] = useState({ name: '', title: '', body: '', orderRef: '', phone: '', website: '' });
  const on = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!rating) { setErr('Choose a star rating.'); return; }
    setBusy(true);
    try { await api('/api/reviews', { method: 'POST', body: { productId, rating, ...f } }); setSent(true); setOpen(false); }
    catch (er) { setErr(er.message); }
    setBusy(false);
  };
  return (
    <section className="border-t border-ink-line" aria-labelledby="reviews-h">
      <div className="wrap grid gap-12 py-20 lg:grid-cols-[320px_1fr]">
        <div>
          <p className="eyebrow mb-3">Reviews</p>
          <h2 id="reviews-h" className="text-4xl">What buyers say</h2>
          {initial.count > 0 ? (
            <div className="mt-6"><p className="font-display text-6xl tabular-nums">{initial.average.toFixed(1)}</p>
              <Stars value={initial.average} size={20} /><p className="mt-2 text-sm text-ivory/55">{initial.count} {initial.count === 1 ? 'review' : 'reviews'}</p></div>
          ) : <p className="mt-4 text-ivory/60">No reviews yet. Bought {productName}? Be the first to share how it wears.</p>}
          {sent ? <p role="status" className="mt-6 rounded-xl border border-gold/50 px-4 py-3 text-sm text-gold">Thank you. Your review will appear once we have read it.</p>
            : <button className="btn mt-6" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? 'Cancel' : 'Write a review'}</button>}
        </div>
        <div>
          {open && (
            <form onSubmit={submit} noValidate className="mb-12 space-y-5 rounded-3xl border border-ink-line bg-ink-2 p-6 sm:p-8">
              <fieldset><legend className="label">Your rating</legend>
                <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="rounded p-1 text-gold">
                      <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill={rating >= n ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                    </button>
                  ))}
                </div></fieldset>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="label" htmlFor="r-name">Your name</label><input id="r-name" className="input" required maxLength={60} value={f.name} onChange={on('name')} autoComplete="name" /></div>
                <div><label className="label" htmlFor="r-title">Headline (optional)</label><input id="r-title" className="input" maxLength={80} value={f.title} onChange={on('title')} /></div>
              </div>
              <div><label className="label" htmlFor="r-body">Your review</label><textarea id="r-body" className="input min-h-[110px] py-3" required minLength={10} maxLength={1000} value={f.body} onChange={on('body')} placeholder="How long did it last? When do you wear it?" /></div>
              <details className="text-sm text-ivory/65"><summary className="cursor-pointer">Bought from us? Add your order to show a verified buyer badge</summary>
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <div><label className="label" htmlFor="r-ref">Order number</label><input id="r-ref" className="input uppercase" placeholder="NP-123456" value={f.orderRef} onChange={on('orderRef')} /></div>
                  <div><label className="label" htmlFor="r-phone">Phone used on the order</label><input id="r-phone" className="input" type="tel" value={f.phone} onChange={on('phone')} /></div>
                </div></details>
              <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={on('website')} /></label></div>
              {err && <p role="alert" className="rounded-xl border border-red-400/50 px-4 py-3 text-sm text-red-200">{err}</p>}
              <button className="btn btn-solid" disabled={busy}>{busy ? 'Sending…' : 'Send review'}</button>
            </form>
          )}
          {initial.items.length ? (
            <ul className="divide-y divide-ink-line">
              {initial.items.map((r) => (
                <li key={r.id} className="py-7 first:pt-0">
                  <div className="flex flex-wrap items-center gap-3"><Stars value={r.rating} /><span className="text-sm font-semibold">{r.name}</span>
                    {r.verified && <span className="rounded-full border border-gold/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider2 text-gold">Verified buyer</span>}
                    <span className="text-xs text-ivory/40">{fmt(r.date)}</span></div>
                  {r.title && <p className="mt-3 font-display text-2xl">{r.title}</p>}
                  <p className="mt-2 max-w-2xl leading-relaxed text-ivory/75">{r.body}</p>
                </li>
              ))}
            </ul>
          ) : !open && <p className="rounded-2xl border border-dashed border-ink-line px-6 py-12 text-center text-ivory/50">Reviews from real buyers appear here after we approve them.</p>}
        </div>
      </div>
    </section>
  );
}
