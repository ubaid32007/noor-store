import { Suspense } from 'react';
import { getCatalog } from '@/lib/catalog';
import CatalogBrowser from '@/components/CatalogBrowser';
import { PageHero } from '@/components/Section';
import { PHOTOS } from '@/lib/util';

export const metadata = { title: 'Shop all fragrances', description: 'The full Noor Parfumerie collection: Noor originals and designer houses. Filter by brand, scent family and who it is for.' };

export default async function Shop() {
  const { products } = await getCatalog();
  return (
    <>
      <PageHero eyebrow="The collection" title="Every" em="fragrance" photo={PHOTOS.darkSurface}>Search by name, brand or a note, then filter by family. Prices include everything except delivery.</PageHero>
      <div className="wrap py-14"><Suspense fallback={<p className="py-20 text-center opacity-60">Loading…</p>}><CatalogBrowser products={products} /></Suspense></div>
    </>
  );
}
