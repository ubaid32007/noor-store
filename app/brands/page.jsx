import Link from 'next/link';
import { getCatalog } from '@/lib/catalog';
import { brandsOf, img } from '@/lib/util';
import { PageHero } from '@/components/Section';
import { Arrow } from '@/components/Icons';
import { PHOTOS } from '@/lib/util';

export const metadata = { title: 'Brands', description: 'Noor Parfumerie and the designer and Arabian fragrance houses we carry.' };

export default async function Brands() {
  const { products } = await getCatalog();
  const brands = brandsOf(products);
  return (
    <>
      <PageHero eyebrow="Houses" title="Brands we" em="carry" photo={PHOTOS.wood}>Our own Noor line, plus designer and Arabian houses chosen for how they wear, not how loudly they are marketed.</PageHero>
      <div className="wrap grid gap-5 py-16 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map((b) => {
          const cover = b.products.find((p) => p.image);
          return (
            <Link key={b.slug} href={`/brands/${b.slug}`} className="group relative flex min-h-[280px] flex-col justify-end overflow-hidden rounded-3xl border border-ink-line bg-ink-2 p-8 transition hover:border-gold">
              {cover && <img src={img(cover.image, 700)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-25 transition duration-700 group-hover:scale-105 group-hover:opacity-40" />}
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
              <div className="relative">
                <p className="text-xs text-ivory/55">{b.products.length} {b.products.length === 1 ? 'fragrance' : 'fragrances'}</p>
                <h2 className="mt-1 text-4xl">{b.name}</h2>
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider2 text-gold">{b.name === 'Noor' ? 'Our own line' : 'View house'} <Arrow width={14} height={14} className="transition group-hover:translate-x-1" /></span>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
