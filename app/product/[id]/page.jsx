import { notFound } from 'next/navigation';
import { getCatalog } from '@/lib/catalog';
import { img, inStock, minPrice } from '@/lib/util';
import ProductDetail from '@/components/ProductDetail';
import Reviews from '@/components/Reviews';
import RecentlyViewed from '@/components/RecentlyViewed';
import { listReviews } from '../../../db.js';

export async function generateMetadata({ params }) {
  const { id } = await params; const { products } = await getCatalog();
  const p = products.find((x) => x.id === id);
  if (!p) return {};
  const name = `${p.brand && p.brand !== 'Noor' ? p.brand + ' ' : ''}${p.name}`;
  return { title: name, description: p.description, openGraph: { title: name, description: p.description, images: p.image ? [img(p.image, 1200)] : [] } };
}

export default async function ProductPage({ params }) {
  const { id } = await params; const { products, settings } = await getCatalog();
  const p = products.find((x) => x.id === id);
  if (!p) notFound();
  const pool = products.filter((x) => x.id !== p.id && !x.isSet);
  const related = [...pool.filter((x) => x.family === p.family), ...pool.filter((x) => x.family !== p.family)].slice(0, 4);
  let reviews = { count: 0, average: 0, items: [] };
  try { reviews = await listReviews(p.id); } catch (e) { console.error('Reviews unavailable:', e.message); }
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description,
    brand: { '@type': 'Brand', name: p.brand || 'Noor' }, image: p.image ? [img(p.image, 1200)] : undefined,
    offers: { '@type': 'Offer', priceCurrency: settings.currency, price: minPrice(p), availability: inStock(p) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' }
  };
  if (reviews.count > 0) ld.aggregateRating = { '@type': 'AggregateRating', ratingValue: reviews.average, reviewCount: reviews.count };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <ProductDetail p={p} related={related} reviews={reviews} />
      <Reviews productId={p.id} productName={p.name} initial={reviews} />
      <RecentlyViewed currentId={p.id} />
    </>
  );
}
