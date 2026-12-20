'use client';
import Link from 'next/link';
import { useStore } from './Providers';
import ProductCard from './ProductCard';

export default function WishlistView() {
  const { products, wish, ready } = useStore();
  const items = products.filter((p) => wish.includes(p.id));
  if (!ready) return <p className="py-20 text-center text-ivory/50">Loading…</p>;
  if (!items.length) return (
    <div className="rounded-2xl border border-dashed border-ink-line px-6 py-20 text-center">
      <p className="font-display text-4xl">Nothing saved yet.</p>
      <p className="mt-3 text-ivory/60">Tap the heart on any fragrance to keep it here.</p>
      <Link href="/shop" className="btn btn-solid mt-8">Browse fragrances</Link>
    </div>
  );
  return <div className="grid grid-cols-1 gap-x-6 gap-y-14 min-[520px]:grid-cols-2 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}
