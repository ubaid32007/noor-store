export const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');

export const money = (n, currency = 'PKR') => `${currency} ${Math.round(n).toLocaleString('en-US')}`;
export const minPrice = (p) => Math.min(...p.sizes.map((s) => s.price));
export const inStock = (p) => p.sizes.some((s) => s.stock > 0);
export const totalStock = (p) => p.sizes.reduce((a, s) => a + Math.max(0, s.stock), 0);
export const allNotes = (p) => [...p.notes.top, ...p.notes.heart, ...p.notes.base];
export const isNoor = (p) => (p.brand || 'Noor') === 'Noor';

/** Resize an Unsplash URL; other hosts are returned untouched. */
export function img(url, w = 900) {
  if (!url) return '';
  if (!url.includes('images.unsplash.com')) return url;
  try {
    const u = new URL(url);
    u.searchParams.set('w', String(w)); u.searchParams.set('q', '78'); u.searchParams.set('auto', 'format'); u.searchParams.set('fit', 'crop');
    return u.toString();
  } catch { return url; }
}

export function brandsOf(products) {
  const map = new Map();
  for (const p of products) {
    if (p.isSet) continue;
    const b = p.brand || 'Noor';
    if (!map.has(b)) map.set(b, { name: b, slug: slugify(b), products: [] });
    map.get(b).products.push(p);
  }
  const list = [...map.values()];
  list.sort((a, b) => (a.name === 'Noor' ? -1 : b.name === 'Noor' ? 1 : a.name.localeCompare(b.name)));
  return list;
}

export const FAMILIES = {
  Floral: 'Rose, jasmine and petals, from sheer to heady.',
  Woody: 'Sandalwood, cedar and oud, dry and warm.',
  Fresh: 'Salt, citrus and green leaves, light on skin.',
  Oriental: 'Saffron, amber and incense, rich and resinous.',
  Gourmand: 'Tea, vanilla and almond, edible warmth.'
};

// Photographs used for page design (Unsplash licence). Product photos live in the database.
const P = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=78`;
export const PHOTOS = {
  hero: P('1771762013405-ad64577dfc55'),
  archBottle: P('1774682060992-46c7e9f2e50b'),
  incense: P('1781015967878-8999936a44b3'),
  darkSurface: P('1794076324843-237539a670ef'),
  wood: P('1794076324797-2d171192433b'),
  clear: P('1458538977777-0549b2370168'),
  jars: P('1622618991746-fe6004db3a47'),
  silver: P('1761659760494-32b921a2449f'),
  blackCap: P('1760920250029-36af9369a0bb'),
  focus: P('1615634260167-c8cdede054de')
};
