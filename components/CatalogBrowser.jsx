'use client';
import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ProductCard from './ProductCard';
import { allNotes, minPrice, inStock } from '@/lib/util';

const PRICES = [['u10', 'Under 10,000', (n) => n < 10000], ['m', '10,000 to 30,000', (n) => n >= 10000 && n <= 30000], ['o30', 'Over 30,000', (n) => n > 30000]];
const SORTS = [['featured', 'Featured'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['name', 'Name A to Z']];

export default function CatalogBrowser({ products, showBrand = true, tone = 'dark' }) {
  const sp = useSearchParams(), router = useRouter(), path = usePathname();
  const q = sp.get('q') || '', brand = sp.get('brand') || 'All', family = sp.get('family') || 'All', gender = sp.get('gender') || 'All', sort = sp.get('sort') || 'featured', price = sp.get('price') || 'All', occ = sp.get('occ') || 'All', strong = sp.get('strong') || 'All';
  const set = (k, v) => {
    const n = new URLSearchParams(sp.toString());
    if (!v || v === 'All' || v === 'featured') n.delete(k); else n.set(k, v);
    router.replace(n.toString() ? `${path}?${n}` : path, { scroll: false });
  };
  const brands = useMemo(() => [...new Set(products.map((p) => p.brand || 'Noor'))], [products]);
  const families = useMemo(() => [...new Set(products.map((p) => p.family))], [products]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = products.filter((p) =>
      (brand === 'All' || (p.brand || 'Noor') === brand) && (family === 'All' || p.family === family) &&
      (gender === 'All' || p.gender === gender || p.gender === 'Unisex') &&
      (price === 'All' || (PRICES.find((x) => x[0] === price)?.[2](minPrice(p)) ?? true)) &&
      (occ === 'All' || p.occ.includes(occ)) && (strong === 'All' || (!p.isSet && p.longevity >= 4)) &&
      (!s || `${p.brand || ''} ${p.name} ${p.family} ${allNotes(p).join(' ')}`.toLowerCase().includes(s)));
    if (sort === 'low') l = [...l].sort((a, b) => minPrice(a) - minPrice(b));
    else if (sort === 'high') l = [...l].sort((a, b) => minPrice(b) - minPrice(a));
    else if (sort === 'name') l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    return [...l.filter(inStock), ...l.filter((p) => !inStock(p))];
  }, [products, q, brand, family, gender, sort, price, occ, strong]);

  const chip = (active) => `rounded-full border px-4 py-2 text-[13px] transition ${active ? 'border-gold bg-gold text-on-gold' : tone === 'light' ? 'border-ivory-ink/25 hover:border-ivory-ink' : 'border-ink-line hover:border-gold'}`;
  const field = tone === 'light' ? 'input input-light' : 'input';
  const reset = () => router.replace(path, { scroll: false });

  return (
    <div>
      <div className="mb-8 grid gap-3 md:grid-cols-[1fr_180px_180px_200px]">
        <div><label className="label" htmlFor="q">Search</label><input id="q" type="search" className={field} placeholder="Name, brand or a note like oud" defaultValue={q} key={q} onChange={(e) => { clearTimeout(window.__qt); const v = e.target.value; window.__qt = setTimeout(() => set('q', v), 250); }} /></div>
        {showBrand && brands.length > 1 && <div><label className="label" htmlFor="brand">Brand</label><select id="brand" className={field} value={brand} onChange={(e) => set('brand', e.target.value)}><option>All</option>{brands.map((b) => <option key={b}>{b}</option>)}</select></div>}
        <div><label className="label" htmlFor="gender">For</label><select id="gender" className={field} value={gender} onChange={(e) => set('gender', e.target.value)}><option>All</option><option>Women</option><option>Men</option></select></div>
        <div><label className="label" htmlFor="sort">Sort by</label><select id="sort" className={field} value={sort} onChange={(e) => set('sort', e.target.value)}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Scent family">
        {['All', ...families].map((f) => <button key={f} aria-pressed={family === f} className={chip(family === f)} onClick={() => set('family', f)}>{f}</button>)}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="More filters">
        <span className="label mb-0 mr-1">Price (PKR)</span>
        {PRICES.map(([v, l]) => <button key={v} aria-pressed={price === v} className={chip(price === v)} onClick={() => set('price', price === v ? 'All' : v)}>{l}</button>)}
        <span className="label mb-0 ml-3 mr-1">Wear</span>
        {[['day', 'Daytime'], ['evening', 'Evening']].map(([v, l]) => <button key={v} aria-pressed={occ === v} className={chip(occ === v)} onClick={() => set('occ', occ === v ? 'All' : v)}>{l}</button>)}
        <button aria-pressed={strong === 'long'} className={chip(strong === 'long')} onClick={() => set('strong', strong === 'long' ? 'All' : 'long')}>Long lasting</button>
      </div>
      <p className="mb-8 mt-5 text-sm opacity-60" aria-live="polite">{list.length} {list.length === 1 ? 'fragrance' : 'fragrances'}</p>
      {list.length ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-14 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((p) => <ProductCard key={p.id} p={p} tone={tone} />)}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-current/30 px-6 py-16 text-center opacity-80">
          <p className="font-display text-3xl">Nothing matches those filters.</p>
          <button className="btn mt-6" onClick={reset}>Clear filters</button>
        </div>
      )}
    </div>
  );
}
