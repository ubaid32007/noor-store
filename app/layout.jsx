import './globals.css';
import Providers from '@/components/Providers';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { getCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3100')),
  title: { default: 'Noor Parfumerie | Fine fragrance in Pakistan', template: '%s | Noor Parfumerie' },
  description: 'Our own Noor fragrances and a curated edit of designer houses, with cash on delivery and order tracking across Pakistan.',
  openGraph: { type: 'website', siteName: 'Noor Parfumerie', title: 'Noor Parfumerie', description: 'Fine fragrance, delivered across Pakistan.' },
  robots: { index: true, follow: true }
};
export const viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#FBF7F0' }, { media: '(prefers-color-scheme: dark)', color: '#0F0B0A' }], width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }) {
  let catalog = null, failed = false;
  try { catalog = await getCatalog(); } catch (e) { console.error('Catalogue unavailable:', e.message); failed = true; }
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('noor-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}" }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {failed ? (
          <main className="grid min-h-screen place-items-center px-6 text-center">
            <div><p className="font-display text-5xl tracking-[.28em]">NOOR</p>
              <p className="mt-6 text-ivory/70">The store is being set up. Please check back in a few minutes.</p></div>
          </main>
        ) : (
          <Providers settings={catalog.settings} products={catalog.products}>
            <Header />
            <main id="main">{children}</main>
            <Footer settings={catalog.settings} products={catalog.products} />
            <CartDrawer />
            <WhatsAppButton />
          </Providers>
        )}
      </body>
    </html>
  );
}
