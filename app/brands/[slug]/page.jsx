import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getCatalog } from '@/lib/catalog';
import { brandsOf, PHOTOS } from '@/lib/util';
import CatalogBrowser from '@/components/CatalogBrowser';
import { Crumbs, PageHero } from '@/components/Section';

const BLURB = {
  Noor: 'Our own fragrances, composed in small batches around saffron, oud, rose and cedar.',
  Dior: 'French couture house, known for fresh, confident scents with global reach.',
  Chanel: 'Parisian house with some of the most recognisable fragrances ever made.',
  Creed: 'Heritage perfumer famous for long-lasting, fruit-forward niche classics.',
  'Tom Ford': 'Rich, dark, modern luxury. The Private Blend range is the benchmark for oud.',
  'Yves Saint Laurent': 'Bold Parisian style translated into fragrance, from lavender to vanilla.',
  'Maison Francis Kurkdjian': 'Contemporary Paris perfumery known for luminous, airy signature scents.',
  Lattafa: 'Dubai house offering warm, generous Arabian-style fragrances at accessible prices.',
  Armaf: 'Dubai-based house with strong, long-lasting fragrances for everyday wear.'
};

export async function generateMetadata({ params }) {
  const { slug } = await params; const { products } = await getCatalog();
  const b = brandsOf(products).find((x) => x.slug === slug);
  return b ? { title: `${b.name} fragrances`, description: BLURB[b.name] || `Shop ${b.name} fragrances at Noor Parfumerie.` } : {};
}

export default async function BrandPage({ params }) {
  const { slug } = await params; const { products } = await getCatalog();
  const b = brandsOf(products).find((x) => x.slug === slug);
  if (!b) notFound();
  return (
    <>
      <PageHero eyebrow="House" title={b.name} photo={b.products.find((p) => p.image)?.image || PHOTOS.darkSurface}>{BLURB[b.name] || `Fragrances from ${b.name}.`}</PageHero>
      <div className="wrap py-14">
        <Crumbs items={[['/', 'Home'], ['/brands', 'Brands'], [null, b.name]]} />
        <Suspense fallback={null}><CatalogBrowser products={b.products} showBrand={false} /></Suspense>
      </div>
    </>
  );
}
