import { getCatalog } from '@/lib/catalog';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'Contact', description: 'Questions about an order or a fragrance? Reach Noor Parfumerie.' };
export default async function Contact() {
  const { settings: s } = await getCatalog();
  const rows = [['WhatsApp', s.whatsapp && `+${s.whatsapp}`, s.whatsapp && `https://wa.me/${s.whatsapp}`], ['Phone', s.contactPhone, s.contactPhone && `tel:${s.contactPhone.replace(/\s/g, '')}`], ['Email', s.contactEmail, s.contactEmail && `mailto:${s.contactEmail}`], ['Hours', s.hours, '']].filter((r) => r[1]);
  return (
    <>
      <PageHero eyebrow="Contact" title="Talk to" em="us">Order questions, gift advice or help choosing a scent.</PageHero>
      <div className="wrap max-w-3xl py-16">
        {rows.length > 1 ? (
          <dl className="divide-y divide-ink-line border-y border-ink-line">
            {rows.map(([k, v, href]) => <div key={k} className="grid gap-1 py-6 sm:grid-cols-[160px_1fr]"><dt className="eyebrow">{k}</dt><dd className="font-display text-3xl break-words">{href ? <a href={href} className="hover:text-gold" {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{v}</a> : v}</dd></div>)}
          </dl>
        ) : <p className="text-ivory/70">Contact details are being added. Meanwhile, you can <a className="underline hover:text-gold" href="/track">track an order</a> or read the <a className="underline hover:text-gold" href="/faq">questions page</a>.</p>}
      </div>
    </>
  );
}
