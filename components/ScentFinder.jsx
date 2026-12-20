'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useStore } from './Providers';
import ProductCard from './ProductCard';
import { inStock } from '@/lib/util';

const QUESTIONS = [
  { q: 'When will you wear it most?', o: [['Daytime and work', { occ: 'day' }], ['Evenings and events', { occ: 'evening' }], ['Anytime', {}]] },
  { q: 'Which mood sounds like you?', o: [['Clean and fresh', { fam: 'Fresh' }], ['Soft and floral', { fam: 'Floral' }], ['Warm and woody', { fam: 'Woody' }], ['Sweet and comforting', { fam: 'Gourmand' }], ['Rich and spiced', { fam: 'Oriental' }]] },
  { q: 'How noticeable should it be?', o: [['Close to the skin', { int: 1 }], ['Present but polite', { int: 2 }], ['Make an entrance', { int: 3 }]] },
  { q: 'Who is it for?', o: [['Women', { g: 'Women' }], ['Men', { g: 'Men' }], ['Anyone', {}]] }
];

export default function ScentFinder() {
  const { products } = useStore();
  const [step, setStep] = useState(0), [ans, setAns] = useState([]);
  const done = step >= QUESTIONS.length;
  const pick = (a) => { setAns((x) => [...x, a]); setStep((s) => s + 1); };
  const reset = () => { setAns([]); setStep(0); };

  let results = [];
  if (done) {
    const a = Object.assign({}, ...ans);
    results = products.filter((p) => !p.isSet && inStock(p)).map((p) => {
      let s = 0;
      if (a.fam && p.family === a.fam) s += 4;
      if (a.occ && p.occ.includes(a.occ)) s += 2;
      if (a.int) s += 3 - Math.abs(p.intensity - a.int) * 1.5;
      if (a.g) s += p.gender === a.g ? 2 : p.gender === 'Unisex' ? 1 : -3;
      return [p, s];
    }).sort((x, y) => y[1] - x[1]).slice(0, 3).map((x) => x[0]);
  }
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-10 flex gap-2" aria-hidden="true">{QUESTIONS.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-gold' : i === step && !done ? 'bg-gold/40' : 'bg-ink-line'}`} />)}</div>
      {!done ? (
        <div key={step} className="animate-rise">
          <p className="eyebrow">Question {step + 1} of {QUESTIONS.length}</p>
          <h2 className="mt-3 text-5xl">{QUESTIONS[step].q}</h2>
          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {QUESTIONS[step].o.map(([label, val]) => <button key={label} onClick={() => pick(val)} className="min-h-[68px] rounded-2xl border border-ink-line px-6 text-left font-display text-2xl transition hover:border-gold hover:bg-gold/5">{label}</button>)}
          </div>
          {step > 0 && <button className="mt-8 text-sm text-ivory/50 underline hover:text-gold" onClick={() => { setAns((x) => x.slice(0, -1)); setStep((s) => s - 1); }}>Back</button>}
        </div>
      ) : (
        <div className="animate-rise">
          <p className="eyebrow">Your matches</p>
          <h2 className="mt-3 text-5xl">Start with <em className="italic text-gold">these</em></h2>
          <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-14 min-[520px]:grid-cols-2 lg:grid-cols-3">{results.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          <div className="mt-12 flex flex-wrap gap-3"><button className="btn" onClick={reset}>Start again</button><Link href="/shop" className="btn btn-solid">Browse everything</Link></div>
        </div>
      )}
    </div>
  );
}
