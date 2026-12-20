import Link from 'next/link';
export default function NotFound() {
  return (
    <section className="wrap grid min-h-[60vh] place-items-center py-24 text-center">
      <div><p className="eyebrow">404</p><h1 className="mt-4 text-6xl">That page <em className="italic text-gold">drifted off</em></h1>
        <p className="mt-5 text-ivory/65">The link may be old, or the fragrance is no longer listed.</p>
        <div className="mt-8 flex justify-center gap-3"><Link href="/shop" className="btn btn-solid">Shop all</Link><Link href="/" className="btn">Home</Link></div></div>
    </section>
  );
}
