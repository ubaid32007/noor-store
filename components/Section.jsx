import Link from 'next/link';
import { Arrow } from './Icons';

export function SectionHead({ eyebrow, title, em, href, cta, light = false, center = false }) {
  return (
    <div className={`mb-10 flex flex-col gap-4 sm:mb-14 sm:flex-row sm:items-end sm:justify-between ${center ? 'items-center text-center sm:flex-col sm:items-center' : ''}`}>
      <div>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="text-[clamp(2.4rem,5.5vw,4.4rem)]">{title}{em && <> <em className={`font-normal italic ${light ? 'text-oxblood' : 'text-gold'}`}>{em}</em></>}</h2>
      </div>
      {href && <Link href={href} className={`btn btn-sm shrink-0 gap-2 ${light ? 'btn-light' : ''}`}>{cta || 'View all'}<Arrow width={16} height={16} /></Link>}
    </div>
  );
}

export function Crumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap gap-2 text-xs text-ivory/50">
      {items.map(([href, label], i) => (
        <span key={label} className="flex gap-2">{i > 0 && <span aria-hidden>/</span>}{href ? <Link href={href} className="hover:text-gold">{label}</Link> : <span className="text-ivory/80">{label}</span>}</span>
      ))}
    </nav>
  );
}

export function PageHero({ eyebrow, title, em, children, photo }) {
  return (
    <section className="relative overflow-hidden border-b border-ink-line">
      {photo && <><img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" /><div className="absolute inset-0 bg-gradient-to-b from-ink/40 to-ink" /></>}
      <div className="wrap relative py-16 sm:py-24">
        {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
        <h1 className="max-w-4xl text-[clamp(2.8rem,7vw,5.6rem)]">{title}{em && <> <em className="font-normal italic text-gold">{em}</em></>}</h1>
        {children && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-ivory/70">{children}</div>}
      </div>
    </section>
  );
}
