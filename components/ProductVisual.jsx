'use client';
import { useState } from 'react';
import Bottle from './Bottle';
import { img } from '@/lib/util';

// A product photo, or a drawn bottle on the product's own colour when there is no photo (or it fails to load).
export default function ProductVisual({ product, w = 800, className = '', contain = false }) {
  const [broken, setBroken] = useState(false);
  const photo = product.image && !broken;
  if (photo) {
    return <img src={img(product.image, w)} alt={`${product.brand && product.brand !== 'Noor' ? product.brand + ' ' : ''}${product.name}`} loading="lazy" decoding="async" onError={() => setBroken(true)}
      className={`h-full w-full ${contain ? 'object-contain' : 'object-cover'} ${className}`} />;
  }
  return (
    <div className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{ background: `radial-gradient(90% 70% at 50% 75%, ${product.color}88, ${product.color}22 60%, rgb(var(--ink-2)))` }}>
      <span className="absolute left-4 top-4 text-[10px] font-semibold uppercase tracking-wider3 text-ivory/60">{product.brand || 'Noor'}</span>
      <Bottle color={product.color} cap={product.cap} shape={product.shape} label={(product.brand && product.brand !== 'Noor' ? product.brand : 'Noor').split(' ')[0]} className="h-[72%] w-auto drop-shadow-[0_24px_24px_rgba(0,0,0,.45)]" />
    </div>
  );
}
