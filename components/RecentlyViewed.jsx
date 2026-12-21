'use client';
import { useEffect, useState } from 'react';
import { useStore } from './Providers';
import ProductCard from './ProductCard';

export default function RecentlyViewed({ currentId }) {
  const { byId } = useStore();
  const [ids, setIds] = useState([]);
  useEffect(() => {
    let list = [];
    try { list = JSON.parse(localStorage.getItem('noor-recent')) || []; } catch { /* storage blocked */ }
    if (!Array.isArray(list)) list = [];
    setIds(list.filter((x) => x !== currentId));
    try { localStorage.setItem('noor-recent', JSON.stringify([currentId, ...list.filter((x) => x !== currentId)].slice(0, 10))); } catch { /* storage blocked */ }
  }, [currentId]);
  const items = ids.map((i) => byId.get(i)).filter(Boolean).slice(0, 4);
  if (!items.length) return null;
  return (
    <section className="border-t border-ink-line"><div className="wrap py-20">
      <p className="eyebrow mb-3">Your history</p><h2 className="mb-10 text-4xl">Recently viewed</h2>
      <div className="grid grid-cols-1 gap-x-6 gap-y-14 min-[520px]:grid-cols-2 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </div></section>
  );
}
