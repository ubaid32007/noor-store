const money = (n, c) => `${c} ${Number(n).toLocaleString('en-US')}`;

export default function TrustBar({ settings }) {
  const items = [
    ['Cash on delivery', 'Pay when your parcel arrives, or by bank transfer.'],
    ['Free shipping', `On orders over ${money(settings.freeShippingOver, settings.currency)}.`],
    ['Tracked orders', 'Follow every order with your order number.'],
    ['Sealed and packed', 'Each bottle is boxed and wrapped before it ships.']
  ];
  return (
    <section aria-label="Why shop with us" className="border-y border-ink-line bg-ink-2">
      <ul className="wrap grid gap-x-8 gap-y-5 py-7 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([t, d]) => (
          <li key={t} className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider2 text-gold">{t}</p>
            <p className="mt-1 text-sm text-ivory/65">{d}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
