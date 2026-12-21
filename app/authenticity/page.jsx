import Link from 'next/link';
import { getCatalog } from '@/lib/catalog';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'Authenticity promise' };
const CHECKS = [
  ['Box and wrapping', 'Sharp printing, straight text and tight, neat cellophane.'],
  ['Batch code', 'The code on the box should match the code on the bottle.'],
  ['Spray and glass', 'An even, heavy bottle and a fine mist from the sprayer.'],
  ['Price', 'A designer price far below the usual market price is a warning sign.']
];
export default async function Authenticity() {
  const { settings: s } = await getCatalog();
  return (
    <>
      <PageHero eyebrow="Our promise" title="Genuine," em="every time" />
      <div className="wrap max-w-3xl space-y-12 py-16">
        <p className="whitespace-pre-line text-lg leading-relaxed text-ivory/75">{s.authenticityText}</p>
        <section><h2 className="text-4xl">Check any bottle yourself</h2>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">{CHECKS.map(([t, d]) => <div key={t} className="rounded-2xl border border-ink-line p-5"><dt className="text-[11px] font-semibold uppercase tracking-wider2 text-gold">{t}</dt><dd className="mt-2 text-ivory/70">{d}</dd></div>)}</dl>
          <p className="mt-6 text-ivory/60">Read the full guide in our journal: <Link href="/journal/how-to-check-a-perfume-is-genuine" className="underline hover:text-gold">How to check a perfume is genuine</Link>.</p>
        </section>
      </div>
    </>
  );
}
