import { cache } from 'react';
import * as D from '../db.js';

// Server-side catalogue access for pages. Reads the same database as the API.
export const getCatalog = cache(async function getCatalog() {
  const [s, all] = await Promise.all([D.getSettings(), D.listProducts({ onlyActive: true })]);
  const products = all.filter((p) => p.sizes.length > 0);
  const settings = {
    storeName: s.storeName, currency: s.currency,
    shippingFee: Number(s.shippingFee) || 0, freeShippingOver: Number(s.freeShippingOver) || 0,
    contactEmail: s.contactEmail, contactPhone: s.contactPhone,
    whatsapp: String(s.whatsapp || '').replace(/\D/g, ''),
    hours: s.hours, announcement: s.announcement
  };
  return { settings, products };
});
