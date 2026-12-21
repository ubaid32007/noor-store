'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { money as fmtMoney } from '@/lib/util';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const read = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
export const lineKey = (id, size) => `${id}|${size}`;

export default function Providers({ settings, products, children }) {
  const [cart, setCart] = useState([]);
  const [promo, setPromo] = useState(null);
  const [wish, setWish] = useState([]);
  const [gift, setGift] = useState({ wrap: false, note: '' });
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(false);
  const toastTimer = useRef();

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const money = useCallback((n) => fmtMoney(n, settings.currency), [settings.currency]);

  // Load the saved bag, then drop anything that no longer exists and cap quantities at stock.
  useEffect(() => {
    const raw = read('noor-cart', []);
    const clean = [];
    for (const i of Array.isArray(raw) ? raw : []) {
      const p = byId.get(i?.id), s = p?.sizes.find((x) => x.label === i.size), q = Math.floor(Number(i?.qty));
      if (p && s && s.stock > 0 && q > 0) clean.push({ id: i.id, size: i.size, qty: Math.min(20, s.stock, q) });
    }
    setCart(clean);
    const pr = read('noor-promo', null);
    if (pr && typeof pr.code === 'string' && pr.percent > 0) setPromo({ code: pr.code, percent: pr.percent });
    const w = read('noor-wish', []);
    setWish(Array.isArray(w) ? w.filter((id) => byId.has(id)) : []);
    setReady(true);
  }, [byId]);
  useEffect(() => { if (ready) { write('noor-cart', cart); write('noor-promo', promo); } }, [cart, promo, ready]);
  useEffect(() => { if (ready) write('noor-wish', wish); }, [wish, ready]);

  const notify = useCallback((msg) => {
    setToast(msg); clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, []);

  const add = useCallback((id, size, qty = 1) => {
    const p = byId.get(id), s = p?.sizes.find((x) => x.label === size);
    if (!s || s.stock < 1) { notify('That size is sold out.'); return false; }
    setCart((c) => {
      const f = c.find((i) => i.id === id && i.size === size);
      const cap = Math.min(20, s.stock), want = Math.min(cap, (f ? f.qty : 0) + qty);
      return f ? c.map((i) => (i === f ? { ...i, qty: want } : i)) : [...c, { id, size, qty: want }];
    });
    return true;
  }, [byId, notify]);
  const quickAdd = useCallback((p) => {
    const s = p.sizes.find((x) => x.stock > 0);
    if (s && add(p.id, s.label, 1)) { notify(`${p.name} added to bag`); }
  }, [add, notify]);
  const setQty = useCallback((id, size, qty) => {
    const s = byId.get(id)?.sizes.find((x) => x.label === size);
    setCart((c) => (qty < 1 ? c.filter((i) => !(i.id === id && i.size === size)) : c.map((i) => (i.id === id && i.size === size ? { ...i, qty: Math.min(20, s ? s.stock : 1, qty) } : i))));
  }, [byId]);
  const clearCart = useCallback(() => { setCart([]); setPromo(null); setGift({ wrap: false, note: '' }); }, []);
  const toggleWish = useCallback((id) => {
    setWish((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));
  }, []);

  const lines = useMemo(() => cart.map((i) => {
    const p = byId.get(i.id), s = p?.sizes.find((x) => x.label === i.size);
    return p && s ? { ...i, product: p, price: s.price, stock: s.stock } : null;
  }).filter(Boolean), [cart, byId]);

  const totals = useMemo(() => {
    const sub = lines.reduce((a, l) => a + l.price * l.qty, 0), count = lines.reduce((a, l) => a + l.qty, 0);
    const disc = promo ? Math.round(sub * promo.percent / 100) : 0, after = sub - disc;
    const free = settings.freeShippingOver > 0 && after >= settings.freeShippingOver;
    const ship = count === 0 ? 0 : (free ? 0 : settings.shippingFee);
    const giftFee = count > 0 && gift.wrap ? settings.giftWrapFee : 0;
    return { sub, count, disc, after, ship, giftFee, total: after + ship + giftFee };
  }, [lines, promo, settings, gift.wrap]);

  const value = { settings, products, byId, money, cart, lines, totals, promo, setPromo, gift, setGift, add, quickAdd, setQty, clearCart, wish, toggleWish,
    drawer, openCart: () => setDrawer(true), closeCart: () => setDrawer(false), notify, toast, ready };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
