import { getCatalog } from '@/lib/catalog';
import { brandsOf } from '@/lib/util';

export default async function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3100');
  let products = []; try { products = (await getCatalog()).products; } catch { /* database offline */ }
  const fixed = ['', '/shop', '/brands', '/collections/noor', '/collections/designer', '/collections/for-him', '/collections/for-her', '/collections/unisex', '/collections/gift-sets', '/scent-finder', '/about', '/contact', '/faq', '/delivery', '/track'];
  return [...fixed, ...brandsOf(products).map((b) => `/brands/${b.slug}`), ...products.map((p) => `/product/${p.id}`)].map((u) => ({ url: base + u }));
}
