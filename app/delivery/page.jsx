import { getCatalog } from '@/lib/catalog';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'Delivery and returns' };
export default async function Delivery() {
  const { settings: s } = await getCatalog();
  const cur = (n) => `${s.currency} ${n.toLocaleString('en-US')}`;
  const blocks = [
    ['Delivery', `Delivery within Pakistan costs ${cur(s.shippingFee)}${s.freeShippingOver ? ` and is free on orders over ${cur(s.freeShippingOver)}` : ''}. We confirm every order by message before dispatch and usually deliver within two to five working days.`],
    ['Payment', 'Pay by cash on delivery or by bank transfer. Bank transfer orders are dispatched after we receive your payment screenshot.'],
    ['Damaged or wrong item', 'Check your parcel when it arrives. If something is damaged or wrong, message us the same day with photos and your order number and we will arrange a replacement.'],
    ['Returns', 'For hygiene reasons we cannot take back opened fragrances. Unopened items in original packaging can be returned within seven days of delivery. Contact us first so we can arrange it.']
  ];
  return (
    <>
      <PageHero eyebrow="Help" title="Delivery and" em="returns" />
      <div className="wrap max-w-3xl space-y-10 py-16">{blocks.map(([h, t]) => <section key={h}><h2 className="text-4xl">{h}</h2><p className="mt-3 text-lg leading-relaxed text-ivory/70">{t}</p></section>)}</div>
    </>
  );
}
