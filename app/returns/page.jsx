import Link from 'next/link';
import { getCatalog } from '@/lib/catalog';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'Returns and exchanges' };
export default async function Returns() {
  const { settings: s } = await getCatalog();
  return (
    <>
      <PageHero eyebrow="Help" title="Returns and" em="exchanges" />
      <div className="wrap max-w-3xl space-y-8 py-16">
        <p className="whitespace-pre-line text-lg leading-relaxed text-ivory/75">{s.returnsPolicy}</p>
        <p className="text-ivory/60">To start a return, message us with your order number. {s.contactEmail || s.contactPhone ? <>You can reach us at {[s.contactPhone, s.contactEmail].filter(Boolean).join(' or ')}.</> : <>Use our <Link href="/contact" className="underline hover:text-gold">contact page</Link>.</>}</p>
        <div className="flex flex-wrap gap-3"><Link href="/delivery" className="btn">Delivery details</Link><Link href="/track" className="btn">Track an order</Link></div>
      </div>
    </>
  );
}
