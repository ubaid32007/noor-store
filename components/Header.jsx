'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useStore } from './Providers';
import SearchOverlay from './SearchOverlay';
import ThemeToggle from './ThemeToggle';
import { Bag, Close, Heart, Menu, Search } from './Icons';

const NAV = [
  ['/shop', 'Shop'],
  ['/brands', 'Brands'],
  ['/collections/noor', 'Noor line'],
  ['/collections/designer', 'Designer'],
  ['/scent-finder', 'Scent finder'],
  ['/about', 'Our story']
];

export default function Header() {
  const { totals, wish, openCart, settings } = useStore();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searching, setSearching] = useState(false);
  const closeSearch = () => setSearching(false);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <>
      {settings.announcement ? <div className="bg-gold px-4 py-2 text-center text-xs font-semibold tracking-wide text-on-gold">{settings.announcement}</div> : null}
      <header className={`sticky top-0 z-40 border-b transition-colors ${scrolled || open ? 'border-ink-line bg-ink/90 backdrop-blur-xl' : 'border-transparent bg-ink/40 backdrop-blur-sm'}`}>
        <div className="wrap flex h-[72px] items-center gap-6">
          <button className="-ml-2 grid h-11 w-11 place-items-center rounded-full lg:hidden" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            {open ? <Close /> : <Menu />}
          </button>
          <Link href="/" className="font-display text-[1.9rem] leading-none tracking-[.28em] text-ivory" aria-label="Noor Parfumerie home">
            NOOR<span className="mt-1 block font-sans text-[8px] font-semibold tracking-[.55em] text-gold">PARFUMERIE</span>
          </Link>
          <nav className="ml-8 hidden items-center gap-7 text-[13px] font-medium lg:flex" aria-label="Main">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} className={`relative py-2 transition-colors hover:text-gold ${path === href || path.startsWith(href + '/') ? 'text-gold' : 'text-ivory/80'}`}>{label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <button onClick={() => setSearching(true)} className="grid h-11 w-11 place-items-center rounded-full hover:text-gold" aria-label="Search the shop"><Search /></button>
            <ThemeToggle />
            <Link href="/wishlist" className="relative grid h-11 w-11 place-items-center rounded-full hover:text-gold" aria-label={`Saved fragrances (${wish.length})`}>
              <Heart />
              {wish.length > 0 && <span className="absolute right-0.5 top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-oxblood-soft px-1 text-[10px] font-bold text-white">{wish.length}</span>}
            </Link>
            <button onClick={openCart} className="relative grid h-11 w-11 place-items-center rounded-full hover:text-gold" aria-label={`Open bag (${totals.count} items)`}>
              <Bag />
              {totals.count > 0 && <span className="absolute right-0.5 top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-on-gold">{totals.count}</span>}
            </button>
          </div>
        </div>
        {open && (
          <nav className="wrap animate-fade border-t border-ink-line pb-5 lg:hidden" aria-label="Mobile">
            {NAV.map(([href, label]) => <Link key={href} href={href} className="flex min-h-[52px] items-center border-b border-ink-line font-display text-2xl">{label}</Link>)}
            <Link href="/track" className="flex min-h-[52px] items-center font-display text-2xl">Track an order</Link>
          </nav>
        )}
      </header>
      {searching && <SearchOverlay onClose={closeSearch} />}
    </>
  );
}
