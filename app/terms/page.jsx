import Link from 'next/link';
import { getCatalog } from '@/lib/catalog';
import { PageHero } from '@/components/Section';

export const metadata = { title: 'Terms of sale', description: 'The terms that apply when you order from us: prices, payment, delivery, returns and more.' };

export default async function Terms() {
  const { settings: s } = await getCatalog();
  const money = (n) => `${s.currency} ${Number(n).toLocaleString('en-US')}`;
  const contact = [s.contactEmail, s.contactPhone].filter(Boolean).join(' or ');
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms of" em="sale" />
      <div className="wrap max-w-3xl space-y-10 py-16 leading-relaxed text-ivory/75">
        <p className="text-sm text-ivory/50">Last updated: December 2026</p>
        <p>By placing an order with {s.storeName} you agree to these terms. They are written to be read, so please do.</p>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Orders</h2>
          <p>When you place an order we send you an order number. That is a confirmation that we received it, and the sale is complete when we confirm it by phone, message or email and dispatch it. We may decline or cancel an order, for example when an item has sold out or the details cannot be verified, and we will refund anything you have already paid.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Prices and payment</h2>
          <p>Prices are in {s.currency} and include everything except delivery and optional gift wrapping, which are shown before you order. Promo codes cannot be combined and may be withdrawn. You can pay by cash on delivery or by bank transfer. For a bank transfer, send the payment to the account shown at checkout and share the receipt with your order number, and we dispatch once it arrives.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Delivery</h2>
          <p>Delivery within Pakistan costs {money(s.shippingFee)}{Number(s.freeShippingOver) > 0 ? `, and is free on orders over ${money(s.freeShippingOver)}` : ''}. Delivery times are estimates and depend on the courier and your city. Please give a complete address and a phone number that is answered, because the courier will call you. Details are on the <Link href="/delivery" className="underline hover:text-gold">delivery page</Link>.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Returns and refunds</h2>
          <p className="whitespace-pre-line">{s.returnsPolicy}</p>
          <p>Fragrances that have been opened, used or sprayed cannot be returned unless they arrive damaged or are not what you ordered. Please check your parcel when it arrives and tell us straight away if anything is wrong.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Product information</h2>
          <p>We describe scents, notes and longevity as accurately as we can. Perception of fragrance is personal and varies with skin and weather, so performance is a guide and not a guarantee. Photos are for illustration and bottle design or packaging may differ slightly from batch to batch. Brand names belong to their owners and are used only to identify the products we sell. Read how we source our stock on the <Link href="/authenticity" className="underline hover:text-gold">authenticity page</Link>.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Reviews</h2>
          <p>Reviews must be honest and about your own experience. We publish them after checking and may remove ones that include abuse, links or personal details.</p>
        </section>

        <section className="space-y-3"><h2 className="font-display text-2xl text-ivory">Liability and law</h2>
          <p>Fragrances can contain allergens. Check the ingredients on the box if you have sensitivities. Our liability for an order is limited to the price you paid for it, as far as the law allows. These terms are governed by the laws of Pakistan.</p>
        </section>

        <p className="text-sm text-ivory/50">Questions? {contact ? <>Reach us at {contact}.</> : <>Visit the <Link href="/contact" className="underline hover:text-gold">contact page</Link>.</>} How we handle your data is in the <Link href="/privacy" className="underline hover:text-gold">privacy policy</Link>.</p>
      </div>
    </>
  );
}
