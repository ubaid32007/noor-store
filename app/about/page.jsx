import Link from 'next/link';
import { PageHero } from '@/components/Section';
import { img, PHOTOS } from '@/lib/util';
export const metadata = { title: 'Our story', description: 'Why Noor Parfumerie exists and how we choose what we sell.' };
export default function About() {
  return (
    <>
      <PageHero eyebrow="Our story" title="Noor means" em="light" photo={PHOTOS.incense}>A small perfumery with two ideas: make scents we would wear ourselves, and edit the wider world of fragrance so you do not have to wade through it.</PageHero>
      <section className="wrap grid items-center gap-12 py-24 lg:grid-cols-2">
        <div className="arch mx-auto aspect-[4/5] w-full max-w-md overflow-hidden border border-gold/30 p-2"><img src={img(PHOTOS.archBottle, 900)} alt="Perfume bottle on dark cloth" className="arch h-full w-full object-cover" loading="lazy" /></div>
        <div className="space-y-6 text-lg leading-relaxed text-ivory/75">
          <h2 className="text-5xl text-ivory">Composed, then <em className="italic text-gold">edited</em></h2>
          <p>The Noor line is built around ingredients that are part of everyday life here: saffron, rose, cardamom, sandalwood and oud. We balance them for warm weather and long days.</p>
          <p>Beside it sits a short list of designer and Arabian houses. We add a fragrance only when we think it earns its place, and we list its notes honestly so you know what you are buying.</p>
          <p>Not sure where to begin? The Discovery Set lets you wear every Noor scent for a day before you choose a bottle.</p>
          <div className="flex flex-wrap gap-3 pt-2"><Link href="/shop" className="btn btn-solid">Shop the collection</Link><Link href="/contact" className="btn">Talk to us</Link></div>
        </div>
      </section>
    </>
  );
}
