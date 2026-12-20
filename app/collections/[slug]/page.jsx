import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getCatalog } from '@/lib/catalog';
import { isNoor, PHOTOS } from '@/lib/util';
import CatalogBrowser from '@/components/CatalogBrowser';
import { Crumbs, PageHero } from '@/components/Section';

const COLLECTIONS = {
  noor: { title: 'The Noor', em: 'line', blurb: 'Our own fragrances. Saffron, oud, rose and cedar, composed for Pakistan\'s weather and wardrobes.', photo: PHOTOS.darkSurface, filter: (p) => isNoor(p) && !p.isSet },
  designer: { title: 'Designer', em: 'houses', blurb: 'Dior, Chanel, Creed, Tom Ford and more, plus Arabian favourites such as Lattafa and Armaf.', photo: PHOTOS.clear, filter: (p) => !isNoor(p) },
  'for-him': { title: 'For', em: 'him', blurb: 'Fragrances marketed to men, from fresh daywear to smoky evenings.', photo: PHOTOS.blackCap, filter: (p) => !p.isSet && (p.gender === 'Men') },
  'for-her': { title: 'For', em: 'her', blurb: 'Floral, gourmand and warm fragrances marketed to women.', photo: PHOTOS.silver, filter: (p) => !p.isSet && (p.gender === 'Women') },
  unisex: { title: 'Worn by', em: 'anyone', blurb: 'Unisex fragrances that belong to whoever is wearing them.', photo: PHOTOS.focus, filter: (p) => !p.isSet && p.gender === 'Unisex' },
  'gift-sets': { title: 'Sets and', em: 'samples', blurb: 'Discovery vials and gift sets. The easiest way to find your scent.', photo: PHOTOS.incense, filter: (p) => p.isSet }
};

export async function generateMetadata({ params }) {
  const { slug } = await params; const c = COLLECTIONS[slug];
  return c ? { title: `${c.title} ${c.em}`, description: c.blurb } : {};
}

export default async function Collection({ params }) {
  const { slug } = await params; const c = COLLECTIONS[slug];
  if (!c) notFound();
  const { products } = await getCatalog();
  return (
    <>
      <PageHero eyebrow="Collection" title={c.title} em={c.em} photo={c.photo}>{c.blurb}</PageHero>
      <div className="wrap py-14">
        <Crumbs items={[['/', 'Home'], ['/shop', 'Shop'], [null, `${c.title} ${c.em}`]]} />
        <Suspense fallback={null}><CatalogBrowser products={products.filter(c.filter)} /></Suspense>
      </div>
    </>
  );
}
