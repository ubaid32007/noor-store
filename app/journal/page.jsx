import Link from 'next/link';
import { ARTICLES } from '@/lib/journal';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'The journal', description: 'Guides to choosing, wearing and caring for fragrance.' };
const fmt = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
export default function Journal() {
  return (
    <>
      <PageHero eyebrow="Journal" title="Notes on" em="fragrance">Practical guides to choosing, wearing and looking after perfume.</PageHero>
      <div className="wrap grid gap-6 py-16 md:grid-cols-2">
        {ARTICLES.map((a) => (
          <Link key={a.slug} href={`/journal/${a.slug}`} className="group flex min-h-[240px] flex-col justify-between rounded-3xl border border-ink-line p-8 transition hover:border-gold hover:bg-ink-2">
            <div><p className="text-xs text-ivory/45">{fmt(a.date)} · {a.read} read</p><h2 className="mt-3 text-4xl leading-tight group-hover:text-gold">{a.title}</h2></div>
            <p className="mt-6 text-ivory/65">{a.summary}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
