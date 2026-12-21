'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from './Providers';
import { Close, Search } from './Icons';

let cache = null;

export default function SearchOverlay({ onClose }) {
  const { money } = useStore();
  const router = useRouter();
  const input = useRef(null);
  const [q, setQ] = useState('');
  const [items, setItems] = useState(cache || []);
  useEffect(() => {
    input.current?.focus();
    const key = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    if (!cache) fetch('/api/store').then((r) => r.json()).then((d) => { cache = d.products || []; setItems(cache); }).catch(() => {});
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [onClose]);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return items.filter((p) => p.active !== false && `${p.brand} ${p.name} ${p.family} ${[...p.notes.top, ...p.notes.heart, ...p.notes.base].join(' ')}`.toLowerCase().includes(s)).slice(0, 6);
  }, [q, items]);
  const submit = (e) => { e.preventDefault(); if (q.trim()) { onClose(); router.push(`/shop?q=${encodeURIComponent(q.trim())}`); } };
  const quick = ['Oud', 'Rose', 'Vanilla', 'Dior', 'Creed', 'Fresh'];
  return (
    <div className="fixed inset-0 z-[60] animate-fade bg-ink/95 backdrop-blur-xl" role="dialog" aria-modal="true" aria-label="Search">
      <div className="wrap pt-6">
        <div className="flex items-center gap-3">
          <form onSubmit={submit} className="flex flex-1 items-center gap-3 border-b border-gold/50 pb-3" role="search">
            <Search />
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search a name, brand or note" aria-label="Search the shop" className="min-w-0 flex-1 bg-transparent font-display text-3xl outline-none placeholder:text-ivory/35 sm:text-4xl" />
          </form>
          <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full border border-ink-line hover:border-gold" aria-label="Close search"><Close /></button>
        </div>
        {q.trim() === '' ? (
          <div className="mt-8"><p className="label">Popular searches</p>
            <div className="flex flex-wrap gap-2">{quick.map((w) => <button key={w} onClick={() => setQ(w)} className="rounded-full border border-ink-line px-4 py-2 text-sm hover:border-gold">{w}</button>)}</div>
          </div>
        ) : hits.length ? (
          <ul className="mt-6 divide-y divide-ink-line" aria-live="polite">
            {hits.map((p) => (
              <li key={p.id}><Link href={`/product/${p.id}`} onClick={onClose} className="flex items-center justify-between gap-4 py-4 hover:text-gold">
                <span className="min-w-0"><span className="block text-[10px] font-semibold uppercase tracking-wider3 text-gold">{p.brand}</span><span className="block truncate font-display text-2xl">{p.name}</span></span>
                <span className="shrink-0 text-sm tabular-nums text-ivory/70">from {money(Math.min(...p.sizes.map((s) => s.price)))}</span>
              </Link></li>
            ))}
            <li className="pt-4"><button onClick={submit} className="text-sm underline hover:text-gold">See all results for “{q.trim()}”</button></li>
          </ul>
        ) : <p className="mt-8 text-ivory/60" aria-live="polite">No fragrance matches “{q.trim()}”. Try a note such as oud, rose or vanilla.</p>}
      </div>
    </div>
  );
}
