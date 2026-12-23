import Link from 'next/link';
import { getCatalog } from '@/lib/catalog';
import { PageHero } from '@/components/Section';

export const metadata = { title: 'Privacy policy', description: 'What personal information we collect, why we collect it and how we look after it.' };

export default async function Privacy() {
  const { settings: s } = await getCatalog();
  const contact = [s.contactEmail, s.contactPhone].filter(Boolean).join(' or ');
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy" em="policy" />
      <div className="wrap max-w-3xl space-y-10 py-16 leading-relaxed text-ivory/75">
        <p className="text-sm text-ivory/50">Last updated: December 2026</p>
        <p>{s.storeName} (&ldquo;we&rdquo;) sells fragrances online in Pakistan. This page explains what we collect when you use this website, why, and the choices you have.</p>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">What we collect</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><b>When you order:</b> your name, phone number, delivery address, city, optional email, any delivery notes or gift message, what you ordered and how you chose to pay.</li>
            <li><b>When you write a review:</b> your name, rating and review text. If you give an order number and phone to show a &ldquo;verified buyer&rdquo; badge, we use them only to check the order.</li>
            <li><b>When you join the newsletter:</b> your email address.</li>
            <li><b>When you message us</b> by phone, email or WhatsApp: whatever you choose to send.</li>
          </ul>
          <p>We do not ask for card numbers. If we add online card payments later, they will be handled by the payment provider and not stored by us.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Why we use it</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>To prepare, deliver and confirm your order, and to contact you about it.</li>
            <li>To keep records of sales, returns and stock.</li>
            <li>To publish reviews you submit, after we approve them. Only your name, rating and text are shown.</li>
            <li>To send newsletters you signed up for. Every message can be unsubscribed from, or write to us and we will remove you.</li>
            <li>To protect the site from spam and abuse.</li>
          </ul>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Who sees it</h2>
          <p>Our team sees your order details. A courier receives your name, phone number and address so that they can deliver the parcel. Our hosting and database providers store the data for us. We do not sell your information or give it to advertisers.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Cookies and browser storage</h2>
          <p>We do not use advertising cookies. Your browser stores your bag, your wishlist, recently viewed fragrances and your light or dark choice on your own device so the site can remember them. Clearing your browser data removes them. The staff sign-in uses a secure cookie that only the shop team receives.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">How long we keep it</h2>
          <p>We keep order records for as long as we need them for accounting, returns and disputes. Newsletter addresses stay until you unsubscribe. You can ask us to delete reviews or other information that we are not required to keep.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Your choices</h2>
          <p>You can ask to see, correct or delete the personal information we hold about you, or to stop receiving newsletters. {contact ? <>Contact us at {contact}.</> : <>Use our <Link href="/contact" className="underline hover:text-gold">contact page</Link>.</>} We take reasonable steps to protect your data, but no website can promise perfect security.</p>
        </section>

        <p className="text-sm text-ivory/50">We may update this policy. The date at the top shows the latest version. See also our <Link href="/terms" className="underline hover:text-gold">terms of sale</Link>.</p>
      </div>
    </>
  );
}
