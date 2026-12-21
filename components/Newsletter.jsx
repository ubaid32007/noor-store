'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function Newsletter() {
  const [email, setEmail] = useState(''), [hp, setHp] = useState(''), [state, setState] = useState({ t: '', ok: false }), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api('/api/subscribe', { method: 'POST', body: { email, website: hp } }); setState({ t: 'You are on the list. Thank you.', ok: true }); setEmail(''); }
    catch (er) { setState({ t: er.message, ok: false }); }
    setBusy(false);
  };
  return (
    <section aria-labelledby="nl-h" className="border-t border-ink-line">
      <div className="wrap grid gap-8 py-14 md:grid-cols-[1fr_1fr] md:items-center">
        <div><h2 id="nl-h" className="text-4xl">New scents, first.</h2><p className="mt-2 max-w-md text-ivory/65">Hear about new arrivals and restocks. A few emails a year, never spam.</p></div>
        <div>
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" noValidate>
            <label htmlFor="nl-email" className="sr-only">Email address</label>
            <input id="nl-email" type="email" className="input" placeholder="you@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label></div>
            <button className="btn btn-solid shrink-0" disabled={busy}>{busy ? 'Joining…' : 'Subscribe'}</button>
          </form>
          {state.t && <p role="status" className={`mt-3 text-sm ${state.ok ? 'text-gold' : 'text-red-300'}`}>{state.t}</p>}
        </div>
      </div>
    </section>
  );
}
