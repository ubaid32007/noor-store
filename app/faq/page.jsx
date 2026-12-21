import { PageHero } from '@/components/Section';
export const metadata = { title: 'Questions', description: 'Delivery, payment, returns and fragrance basics.' };
const FAQ = [
  ['Can I send a fragrance as a gift?', 'Yes. Tick "This is a gift" at checkout to add gift wrapping and a card with your message. Prices are not included in the parcel.'],
  ['Are the reviews real?', 'Yes. Reviews are written by customers and we publish them after reading them. A verified buyer badge means the customer gave an order number and phone number that match an order containing that fragrance.'],
  ['How long does delivery take?', 'Orders are confirmed by message and dispatched within one to two working days. Delivery usually takes two to five working days depending on your city.'],
  ['How do I pay?', 'Choose cash on delivery, or bank transfer. For bank transfer the account details appear after you place the order. Send us the payment screenshot with your order number.'],
  ['Can I track my order?', 'Yes. Use the Track page with your order number and the phone number you gave at checkout.'],
  ['Can I try a scent before buying a bottle?', 'The Discovery Set contains a 2 ml vial of every Noor fragrance. It is the easiest way to choose.'],
  ['What if my parcel arrives damaged?', 'Message us the same day with a photo and your order number and we will arrange a replacement. See Delivery and returns for details.'],
  ['What do the strength, longevity and projection meters mean?', 'They are our guide, not a lab test. Strength is how concentrated the scent feels. Longevity is how long it stays on skin. Projection is how far it carries around you.']
];
export default function Faq() {
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageHero eyebrow="Help" title="Common" em="questions" />
      <div className="wrap max-w-3xl py-16">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group border-t border-ink-line py-1 last:border-b">
            <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between gap-6 font-display text-2xl [&::-webkit-details-marker]:hidden">{q}<span className="text-3xl font-light text-gold transition group-open:rotate-45">+</span></summary>
            <p className="max-w-2xl pb-6 leading-relaxed text-ivory/65">{a}</p>
          </details>
        ))}
      </div>
    </>
  );
}
