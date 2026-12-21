import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ARTICLES, getArticle } from '@/lib/journal';
import { Crumbs } from '@/components/Section';

export async function generateMetadata({ params }) {
  const { slug } = await params; const a = getArticle(slug);
  return a ? { title: a.title, description: a.summary } : {};
}
const fmt = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export default async function Article({ params }) {
  const { slug } = await params; const a = getArticle(slug);
  if (!a) notFound();
  const more = ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 2);
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, datePublished: a.date, description: a.summary };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <article className="wrap max-w-3xl py-12 sm:py-16">
        <Crumbs items={[['/', 'Home'], ['/journal', 'Journal'], [null, a.title]]} />
        <p className="text-xs text-ivory/45">{fmt(a.date)} · {a.read} read</p>
        <h1 className="mt-3 text-[clamp(2.6rem,6vw,4.6rem)]">{a.title}</h1>
        <div className="mt-10 space-y-5 text-lg leading-relaxed text-ivory/75">
          {a.body.map((t, i) => (t.startsWith('## ') ? <h2 key={i} className="!mt-10 text-3xl text-ivory">{t.slice(3)}</h2> : <p key={i}>{t}</p>))}
        </div>
        <div className="mt-14 rounded-3xl border border-ink-line bg-ink-2 p-8"><p className="font-display text-3xl">Not sure where to start?</p>
          <div className="mt-5 flex flex-wrap gap-3"><Link href="/scent-finder" className="btn btn-solid">Take the scent finder</Link><Link href="/shop" className="btn">Browse the shop</Link></div></div>
        <div className="mt-14"><p className="eyebrow mb-4">Keep reading</p>
          <ul className="space-y-3">{more.map((m) => <li key={m.slug}><Link href={`/journal/${m.slug}`} className="font-display text-2xl hover:text-gold">{m.title}</Link></li>)}</ul></div>
      </article>
    </>
  );
}
