import Link from 'next/link';
import { getCatalog } from '@/lib/catalog';
import { brandsOf, FAMILIES, img, isNoor, PHOTOS } from '@/lib/util';
import ProductCard from '@/components/ProductCard';
import { SectionHead } from '@/components/Section';
import { Arrow } from '@/components/Icons';
import TrustBar from '@/components/TrustBar';
import { ARTICLES } from '@/lib/journal';

export default async function Home() {
  const { settings, products } = await getCatalog();
  const noor = products.filter((p) => isNoor(p) && !p.isSet);
  const designer = products.filter((p) => !isNoor(p));
  const set = products.find((p) => p.isSet);
  const brands = brandsOf(products);
  const feature = noor[0];
  const ticker = brands.map((b) => b.name);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate -mt-[72px] overflow-hidden">
        <img src={img(PHOTOS.hero, 1800)} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-ink/20" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-ink to-transparent" />
        <div className="wrap grid min-h-[min(100svh,860px)] items-center gap-10 pb-20 pt-36 lg:grid-cols-[1.15fr_.85fr]">
          <div className="animate-rise">
            <p className="eyebrow mb-6">Noor Parfumerie · نور</p>
            <h1 className="text-[clamp(3.6rem,10vw,8.4rem)] leading-[.9]">Wear the <em className="font-normal italic text-gold">light.</em></h1>
            <p className="mt-8 max-w-lg text-lg leading-relaxed text-ivory/75">Our own Noor fragrances beside a considered edit of the great houses. Cash on delivery, tracked orders and free shipping over {settings.currency} {settings.freeShippingOver.toLocaleString('en-US')}.</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/shop" className="btn btn-solid">Shop all fragrances <Arrow width={16} height={16} /></Link>
              <Link href="/scent-finder" className="btn">Find your scent</Link>
            </div>
          </div>
          {feature && (
            <Link href={`/product/${feature.id}`} className="group relative hidden justify-self-end lg:block" aria-label={`Featured: ${feature.name}`}>
              <div className="arch relative h-[520px] w-[380px] overflow-hidden border border-gold/40 p-2">
                <div className="arch h-full w-full overflow-hidden"><img src={img(PHOTOS.archBottle, 900)} alt="A perfume bottle resting on dark cloth" className="h-full w-full object-cover transition duration-[1200ms] group-hover:scale-105" /></div>
              </div>
              <div className="absolute -left-10 bottom-10 w-60 rounded-2xl border border-ink-line bg-ink/90 p-5 backdrop-blur-xl">
                <p className="eyebrow">Featured</p>
                <p className="mt-2 font-display text-3xl leading-none">{feature.name}</p>
                <p className="mt-2 text-xs text-ivory/60">{feature.family} · {feature.notes.top[0]}, {feature.notes.heart[0]}</p>
              </div>
            </Link>
          )}
        </div>
      </section>

      <TrustBar settings={settings} />

      {/* Brand marquee */}
      <div className="overflow-hidden border-y border-ink-line bg-ink-2 py-5" aria-hidden="true">
        <div className="flex w-max animate-marquee">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {[...ticker, ...ticker].map((b, i) => <span key={k + b + i} className="flex items-center gap-10 pr-10 font-display text-3xl italic text-ivory/70">{b}<span className="h-1.5 w-1.5 rotate-45 bg-gold" /></span>)}
            </div>
          ))}
        </div>
      </div>

      {/* Houses */}
      <section className="wrap py-24 sm:py-32">
        <SectionHead eyebrow="Shop by house" title="Houses we" em="carry" href="/brands" cta="All brands" />
        <div className="grid gap-px overflow-hidden rounded-3xl border border-ink-line bg-ink-line sm:grid-cols-2 lg:grid-cols-4">
          {brands.slice(0, 8).map((b, i) => {
            const cover = b.products.find((p) => p.image);
            return (
              <Link key={b.slug} href={`/brands/${b.slug}`} className="group relative flex min-h-[220px] flex-col justify-between overflow-hidden bg-ink p-7 transition hover:bg-ink-3">
                {cover && <img src={img(cover.image, 500)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 group-hover:opacity-30" />}
                <span className="relative text-xs tabular-nums text-ivory/40">{b.products.length} {b.products.length === 1 ? 'fragrance' : 'fragrances'}</span>
                <span className="relative">
                  <span className="block font-display text-4xl leading-none">{b.name}</span>
                  <span className="mt-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider2 text-gold">{i === 0 ? 'Our own line' : 'Explore'} <Arrow width={14} height={14} className="transition group-hover:translate-x-1" /></span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Noor line, ivory band */}
      <section className="band-ivory">
        <div className="wrap py-24 sm:py-32">
          <SectionHead light eyebrow="The Noor line" title="Composed" em="in-house" href="/collections/noor" cta="See the line" />
          <div className="grid grid-cols-1 gap-x-6 gap-y-14 min-[520px]:grid-cols-2 lg:grid-cols-4">
            {noor.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} tone="light" />)}
          </div>
        </div>
      </section>

      {/* Discovery */}
      {set && (
        <section className="relative isolate overflow-hidden">
          <img src={img(PHOTOS.incense, 1800)} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
          <div className="wrap py-28 sm:py-40">
            <div className="max-w-xl">
              <p className="eyebrow mb-4">Try before you commit</p>
              <h2 className="text-[clamp(2.8rem,7vw,5.5rem)]">The <em className="font-normal italic text-gold">Discovery</em> Set</h2>
              <p className="mt-6 text-lg leading-relaxed text-ivory/75">Nine 2 ml vials, one for every Noor fragrance. Wear each for a day, then choose a full bottle with confidence.</p>
              <div className="mt-9 flex flex-wrap items-center gap-5">
                <Link href={`/product/${set.id}`} className="btn btn-solid">Get the set <Arrow width={16} height={16} /></Link>
                <span className="font-display text-3xl">{settings.currency} {set.sizes[0].price.toLocaleString('en-US')}</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Designer */}
      {designer.length > 0 && (
        <section className="wrap py-24 sm:py-32">
          <SectionHead eyebrow="Designer" title="The icons," em="edited" href="/collections/designer" cta="All designer" />
          <div className="grid grid-cols-1 gap-x-6 gap-y-14 min-[520px]:grid-cols-2 lg:grid-cols-4">
            {designer.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {/* Quick ways to shop */}
      <section className="wrap py-20 sm:py-24">
        <SectionHead eyebrow="Shop your way" title="Find it by" em="budget or moment" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['/shop?price=u10', 'Under 10,000', `Everyday Noor scents under ${settings.currency} 10,000.`],
            ['/shop?price=o30', 'Over 30,000', 'Designer icons and rare houses.'],
            ['/shop?occ=day', 'For the day', 'Light, clean and easy at the office.'],
            ['/shop?occ=evening', 'For the evening', 'Deeper scents for dinners and events.']
          ].map(([href, t, d]) => (
            <Link key={href} href={href} className="group flex min-h-[170px] flex-col justify-between rounded-2xl border border-ink-line p-6 transition hover:border-gold hover:bg-ink-2">
              <span className="font-display text-3xl leading-tight">{t}</span>
              <span className="flex items-end justify-between gap-4 text-sm text-ivory/60">{d}<Arrow width={18} height={18} className="shrink-0 text-gold transition group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* Journal */}
      <section className="wrap py-20 sm:py-24">
        <SectionHead eyebrow="Journal" title="Notes on" em="fragrance" href="/journal" cta="All guides" />
        <div className="grid gap-4 md:grid-cols-3">
          {ARTICLES.slice(0, 3).map((a) => (
            <Link key={a.slug} href={`/journal/${a.slug}`} className="group flex min-h-[200px] flex-col justify-between rounded-2xl border border-ink-line p-6 transition hover:border-gold hover:bg-ink-2">
              <h3 className="font-display text-3xl leading-tight group-hover:text-gold">{a.title}</h3>
              <p className="mt-6 text-sm text-ivory/55">{a.read} read</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Families */}
      <section className="border-y border-ink-line bg-ink-2">
        <div className="wrap py-24 sm:py-28">
          <SectionHead eyebrow="Scent families" title="Start with" em="a mood" href="/scent-finder" cta="Take the quiz" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Object.entries(FAMILIES).map(([f, d]) => {
              const n = products.filter((p) => p.family === f).length, sample = products.find((p) => p.family === f);
              return (
                <Link key={f} href={`/shop?family=${f}`} className="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-2xl border border-ink-line p-6 transition hover:border-gold"
                  style={{ background: `linear-gradient(180deg, transparent 20%, ${sample?.color || '#444'}55 120%), rgb(var(--ink-2))` }}>
                  <span className="text-xs text-ivory/50">{n} fragrances</span>
                  <span className="mt-1 font-display text-4xl">{f}</span>
                  <span className="mt-2 text-sm leading-snug text-ivory/60">{d}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Promises */}
      <section className="wrap grid gap-10 py-20 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Cash on delivery', 'Pay when your parcel arrives, or by bank transfer if you prefer.'],
          ['Tracked orders', 'Follow every order with your order number and phone number.'],
          ['Free delivery', `On orders over ${settings.currency} ${settings.freeShippingOver.toLocaleString('en-US')}.`],
          ['Sample first', 'The Discovery Set lets you wear the Noor line before buying a bottle.']
        ].map(([t, d]) => (
          <div key={t} className="border-t border-gold/50 pt-5"><h3 className="font-display text-2xl">{t}</h3><p className="mt-2 text-sm leading-relaxed text-ivory/60">{d}</p></div>
        ))}
      </section>
    </>
  );
}
