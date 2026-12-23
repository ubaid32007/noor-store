import Link from 'next/link';
import { brandsOf } from '@/lib/util';
import Newsletter from './Newsletter';

export default function Footer({ settings, products }) {
  const brands = brandsOf(products).slice(0, 6);
  const wa = settings.whatsapp ? `https://wa.me/${settings.whatsapp}` : '';
  return (
    <footer className="border-t border-ink-line bg-ink-2">
      <Newsletter />
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="font-display text-4xl tracking-[.28em]">NOOR</p>
          <p className="mt-1 text-[9px] font-semibold tracking-[.55em] text-gold">PARFUMERIE</p>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-ivory/60">Our own fragrances and a considered edit of the world&apos;s great houses, delivered across Pakistan.</p>
        </div>
        <div>
          <h3 className="eyebrow mb-4 font-sans">Shop</h3>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            <li><Link href="/shop" className="hover:text-gold">All fragrances</Link></li>
            <li><Link href="/collections/noor" className="hover:text-gold">The Noor line</Link></li>
            <li><Link href="/collections/designer" className="hover:text-gold">Designer</Link></li>
            <li><Link href="/collections/gift-sets" className="hover:text-gold">Discovery set</Link></li>
            <li><Link href="/scent-finder" className="hover:text-gold">Scent finder</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow mb-4 font-sans">Houses</h3>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            {brands.map((b) => <li key={b.slug}><Link href={`/brands/${b.slug}`} className="hover:text-gold">{b.name}</Link></li>)}
            <li><Link href="/brands" className="text-gold hover:underline">All brands</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow mb-4 font-sans">Help</h3>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            <li><Link href="/track" className="hover:text-gold">Track an order</Link></li>
            <li><Link href="/delivery" className="hover:text-gold">Delivery</Link></li>
            <li><Link href="/returns" className="hover:text-gold">Returns</Link></li>
            <li><Link href="/authenticity" className="hover:text-gold">Authenticity</Link></li>
            <li><Link href="/privacy" className="hover:text-gold">Privacy</Link></li>
            <li><Link href="/terms" className="hover:text-gold">Terms of sale</Link></li>
            <li><Link href="/journal" className="hover:text-gold">Journal</Link></li>
            <li><Link href="/faq" className="hover:text-gold">Questions</Link></li>
            <li><Link href="/contact" className="hover:text-gold">Contact</Link></li>
            {wa && <li><a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-gold">WhatsApp</a></li>}
          </ul>
          {(settings.contactPhone || settings.contactEmail) && (
            <p className="mt-5 space-y-1 text-sm text-ivory/60">
              {settings.contactPhone && <span className="block">{settings.contactPhone}</span>}
              {settings.contactEmail && <span className="block break-all">{settings.contactEmail}</span>}
            </p>
          )}
        </div>
      </div>
      <div className="border-t border-ink-line">
        <div className="wrap flex flex-col gap-2 py-6 text-xs text-ivory/45 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.storeName}. All brand names belong to their respective owners.</p>
          <p>{settings.hours}</p>
        </div>
      </div>
    </footer>
  );
}
