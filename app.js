import './env.js';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

/* ---------- Small helpers ---------- */
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (msg) => new HttpError(400, msg);
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function str(v, label, { min = 0, max = 200 } = {}) {
  const s = (v == null ? '' : String(v)).trim();
  if (s.length < min) throw bad(`${label} is required.`);
  if (s.length > max) throw bad(`${label} is too long (max ${max} characters).`);
  return s;
}
function int(v, label, { min = 0, max = 10_000_000 } = {}) {
  const n = Number(v);
  if (v === '' || v === null || !Number.isInteger(n) || n < min || n > max) throw bad(`${label} must be a whole number between ${min} and ${max}.`);
  return n;
}
const iso = (t) => (t instanceof Date ? t.toISOString() : t);
const digits = (s) => String(s || '').replace(/\D/g, '');

/* ---------- Rate limiting (in memory, per server instance) ---------- */
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now);
  hits.set(key, arr);
  return false;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 3_600_000) hits.delete(k);
}, 600_000).unref();

/* ---------- Admin auth ---------- */
let ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) {
  if (PROD) { console.error('ADMIN_PASSWORD must be set in production.'); process.exit(1); }
  ADMIN_PASSWORD = crypto.randomBytes(6).toString('hex');
  console.log(`\n  Admin password for this run: ${ADMIN_PASSWORD}\n  Set ADMIN_PASSWORD in .env to choose your own.\n`);
} else if (ADMIN_PASSWORD.length < (PROD ? 10 : 8)) {
  console.error(`ADMIN_PASSWORD must be at least ${PROD ? 10 : 8} characters.`);
  process.exit(1);
}

function loadSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) return process.env.SESSION_SECRET;
  const f = path.join(D.DATA_DIR, '.session_secret');
  try { return fs.readFileSync(f, 'utf8').trim(); } catch { /* not created yet */ }
  try {
    fs.mkdirSync(D.DATA_DIR, { recursive: true });
    const s = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(f, s, { mode: 0o600 });
    return s;
  } catch {
    if (PROD) { console.error('SESSION_SECRET (16+ characters) must be set when the server cannot write files.'); process.exit(1); }
    return crypto.randomBytes(32).toString('hex');
  }
}
const SECRET = loadSecret();
const sign = (v) => crypto.createHmac('sha256', SECRET).update(v).digest('hex');
const sha = (v) => crypto.createHash('sha256').update(v).digest();

function makeToken() {
  const exp = String(Date.now() + 12 * 3_600_000);
  return `${exp}.${sign(exp)}`;
}
function validToken(t) {
  if (!t) return false;
  const [exp, sig] = t.split('.');
  if (!exp || !sig) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b) && Number(exp) > Date.now();
}
function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) { try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* ignore */ } }
  }
  return out;
}
function requireAdmin(req, res, next) {
  if (!validToken(cookies(req).noor_admin)) return res.status(401).json({ error: 'Please sign in.' });
  // Cookie is SameSite=Strict; this header adds a second check for state-changing calls.
  if (req.method !== 'GET' && req.get('x-requested-with') !== 'noor-admin') return res.status(403).json({ error: 'Request blocked.' });
  next();
}

/* ---------- App + security headers ---------- */
const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);
else if (process.env.VERCEL) app.set('trust proxy', 1);

// Keep this policy in sync with vercel.json, which applies it to the static pages.
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': [
      "default-src 'self'", "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      'font-src https://fonts.gstatic.com', "img-src 'self' data: https:", "connect-src 'self'",
      "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'"
    ].join('; ')
  });
  if (PROD && req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
});
app.use(express.json({ limit: '64kb' }));

app.get('/healthz', ah(async (req, res) => { await D.query('SELECT 1'); res.type('text').send('ok'); }));

/* ---------- Public API ---------- */
function publicSettings(s) {
  return {
    storeName: s.storeName, currency: s.currency,
    shippingFee: Number(s.shippingFee) || 0, freeShippingOver: Number(s.freeShippingOver) || 0,
    contactEmail: s.contactEmail, contactPhone: s.contactPhone, whatsapp: digits(s.whatsapp),
    hours: s.hours, announcement: s.announcement,
    giftWrapFee: Number(s.giftWrapFee) || 0, returnsPolicy: s.returnsPolicy || '', authenticityText: s.authenticityText || ''
  };
}

app.get('/api/store', ah(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const products = (await D.listProducts({ onlyActive: true })).filter((p) => p.sizes.length > 0);
  res.json({ settings: publicSettings(await D.getSettings()), products });
}));

app.post('/api/promo', ah(async (req, res) => {
  if (limited(`promo:${req.ip}`, 30, 600_000)) throw new HttpError(429, 'Too many attempts. Please wait a few minutes.');
  const code = str(req.body?.code, 'Promo code', { min: 1, max: 40 }).toUpperCase();
  const [p] = await D.query('SELECT * FROM promos WHERE code = $1 AND active = 1', [code]);
  if (!p || (p.max_uses > 0 && p.uses >= p.max_uses)) throw bad('That promo code is not valid.');
  res.json({ code: p.code, percent: p.percent });
}));

const PAYMENTS = ['Cash on delivery', 'Bank transfer'];

async function createOrder(body, settings) {
  // Honeypot: real customers never see or fill this field.
  if (body.website) throw bad('Could not place the order.');

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length < 1 || rawItems.length > 30) throw bad('Your bag is empty.');
  const merged = new Map();
  for (const it of rawItems) {
    const id = str(it?.id, 'Product', { min: 1, max: 80 });
    const size = str(it?.size, 'Size', { min: 1, max: 40 });
    const qty = int(it?.qty, 'Quantity', { min: 1, max: 20 });
    const k = `${id}|${size}`;
    merged.set(k, { id, size, qty: Math.min(20, (merged.get(k)?.qty || 0) + qty) });
  }

  const c = body.customer || {};
  const customer = {
    name: str(c.name, 'Full name', { min: 2, max: 80 }),
    phone: str(c.phone, 'Phone', { min: 9, max: 24 }),
    email: str(c.email, 'Email', { max: 120 }),
    address: str(c.address, 'Delivery address', { min: 6, max: 250 }),
    city: str(c.city, 'City', { min: 2, max: 60 }),
    notes: str(c.notes, 'Notes', { max: 300 })
  };
  if (!/^[+0-9][0-9\s-]{8,}$/.test(customer.phone)) throw bad('Enter a valid phone number.');
  if (customer.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email)) throw bad('Enter a valid email address or leave it empty.');
  const payment = String(body.payment || '');
  if (!PAYMENTS.includes(payment)) throw bad('Choose a payment method.');

  const giftWrap = body.giftWrap === true;
  const giftNote = giftWrap ? str(body.giftNote, 'Gift message', { max: 200 }) : '';
  const giftFee = giftWrap ? Number(settings.giftWrapFee) || 0 : 0;
  const shippingFee = Number(settings.shippingFee) || 0;
  const freeOver = Number(settings.freeShippingOver) || 0;
  const promoIn = body.promo ? String(body.promo).trim().toUpperCase() : '';

  return D.tx(async (db) => {
    const lines = [];
    let subtotal = 0;
    for (const it of merged.values()) {
      const [v] = await db.query(
        `SELECT v.id, v.price, v.stock, v.label, p.id AS pid, p.name, p.active
         FROM variants v JOIN products p ON p.id = v.product_id WHERE p.id = $1 AND v.label = $2`, [it.id, it.size]);
      if (!v || v.active !== 1) throw new HttpError(409, 'One of the items in your bag is no longer available. Your bag has been refreshed.');
      if (v.stock < it.qty) {
        throw new HttpError(409, v.stock === 0
          ? `${v.name} (${v.label}) just sold out.`
          : `Only ${v.stock} left of ${v.name} (${v.label}). Please lower the quantity.`);
      }
      subtotal += v.price * it.qty;
      lines.push({ vid: v.id, pid: v.pid, name: v.name, size: v.label, price: v.price, qty: it.qty });
    }

    let discount = 0, promoCode = '';
    if (promoIn) {
      // One atomic statement: the use limit cannot be exceeded by two orders at once.
      const [pr] = await db.query(
        `UPDATE promos SET uses = uses + 1 WHERE code = $1 AND active = 1 AND (max_uses = 0 OR uses < max_uses) RETURNING code, percent`, [promoIn]);
      if (!pr) throw bad('That promo code is not valid.');
      discount = Math.round((subtotal * pr.percent) / 100);
      promoCode = pr.code;
    }
    const after = subtotal - discount;
    const shipping = freeOver > 0 && after >= freeOver ? 0 : shippingFee;
    const total = after + shipping + giftFee;

    // Lowest id first, so two orders never lock the same rows in opposite order.
    for (const l of [...lines].sort((a, b) => a.vid - b.vid)) {
      const r = await db.query('UPDATE variants SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING id', [l.qty, l.vid]);
      if (!r.length) throw new HttpError(409, `${l.name} (${l.size}) just sold out.`);
    }

    let ref;
    for (let i = 0; i < 10; i++) {
      ref = `NP-${crypto.randomInt(100000, 999999)}`;
      if (!(await db.query('SELECT 1 FROM orders WHERE ref = $1', [ref])).length) break;
    }
    const [row] = await db.query(
      `INSERT INTO orders (ref, name, phone, email, address, city, notes, payment, promo, subtotal, discount, shipping, total, gift_wrap, gift_fee, gift_note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
      [ref, customer.name, customer.phone, customer.email, customer.address, customer.city, customer.notes, payment, promoCode, subtotal, discount, shipping, total, giftWrap ? 1 : 0, giftFee, giftNote]);
    for (const l of lines) {
      await db.query('INSERT INTO order_items (order_id, product_id, variant_id, name, size, unit_price, qty) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [row.id, l.pid, l.vid, l.name, l.size, l.price, l.qty]);
    }
    return { orderId: row.id, ref, total, subtotal, discount, shipping, giftFee, giftNote, giftWrap, payment, customer, lines };
  });
}

app.post('/api/orders', ah(async (req, res) => {
  if (limited(`order:${req.ip}`, 8, 3_600_000)) throw new HttpError(429, 'Too many orders from this connection. Please try again later.');
  const settings = await D.getSettings();
  const o = await createOrder(req.body || {}, settings);
  // Awaited on purpose: hosted functions can be frozen right after the response is sent.
  try { await notifyOrder(o, settings); } catch (e) { console.error('Notification failed:', e.message); }
  res.status(201).json({
    ref: o.ref, total: o.total, subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, giftFee: o.giftFee, payment: o.payment,
    bankDetails: o.payment === 'Bank transfer' ? settings.bankDetails : '',
    whatsapp: digits(settings.whatsapp)
  });
}));

// Customers check an order with its reference and the phone number they ordered with.
app.get('/api/track', ah(async (req, res) => {
  if (limited(`track:${req.ip}`, 20, 600_000)) throw new HttpError(429, 'Too many lookups. Please wait a few minutes.');
  const ref = String(req.query.ref || '').trim().toUpperCase();
  const phone = digits(req.query.phone);
  const [o] = await D.query('SELECT * FROM orders WHERE ref = $1', [ref]);
  if (!o || phone.length < 7 || digits(o.phone).slice(-7) !== phone.slice(-7)) throw new HttpError(404, 'We could not find an order with those details.');
  const items = await D.query('SELECT name, size, qty, unit_price FROM order_items WHERE order_id = $1', [o.id]);
  res.json({ ref: o.ref, status: o.status, paid: !!o.paid, total: o.total, createdAt: iso(o.created_at), payment: o.payment, items });
}));

/* ---------- Reviews and newsletter ---------- */
app.get('/api/reviews', ah(async (req, res) => {
  const id = str(req.query.product, 'Product', { min: 1, max: 80 });
  res.set('Cache-Control', 'no-store');
  res.json(await D.listReviews(id));
}));

app.post('/api/reviews', ah(async (req, res) => {
  const b = req.body || {};
  if (b.website) throw bad('Could not send your review.');
  if (limited(`review:${req.ip}`, 5, 3_600_000)) throw new HttpError(429, 'Too many reviews from this connection. Please try again later.');
  const productId = str(b.productId, 'Product', { min: 1, max: 80 });
  const [prod] = await D.query('SELECT id FROM products WHERE id = $1 AND active = 1', [productId]);
  if (!prod) throw bad('That fragrance was not found.');
  const name = str(b.name, 'Your name', { min: 2, max: 60 });
  const rating = int(b.rating, 'Rating', { min: 1, max: 5 });
  const title = str(b.title, 'Title', { max: 80 });
  const body = str(b.body, 'Review', { min: 10, max: 1000 });
  if (/https?:\/\/|www\./i.test(`${title} ${body}`)) throw bad('Please leave links out of your review.');
  // A review is marked verified only when the order reference and phone match an order containing this fragrance.
  let verified = 0;
  const ref = String(b.orderRef || '').trim().toUpperCase();
  if (ref) {
    const phone = digits(b.phone);
    const [o] = await D.query("SELECT id, phone FROM orders WHERE ref = $1 AND status <> 'cancelled'", [ref]);
    if (!o || phone.length < 7 || digits(o.phone).slice(-7) !== phone.slice(-7)) throw bad('We could not match that order reference and phone number. Leave both empty to post without verification.');
    const has = await D.query('SELECT 1 FROM order_items WHERE order_id = $1 AND product_id = $2', [o.id, productId]);
    if (!has.length) throw bad('That order does not include this fragrance.');
    verified = 1;
  }
  await D.query('INSERT INTO reviews (product_id, name, rating, title, body, verified) VALUES ($1,$2,$3,$4,$5,$6)', [productId, name, rating, title, body, verified]);
  res.status(201).json({ ok: true });
}));

app.post('/api/subscribe', ah(async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.status(201).json({ ok: true });
  if (limited(`sub:${req.ip}`, 5, 3_600_000)) throw new HttpError(429, 'Too many attempts. Please try again later.');
  const email = str(b.email, 'Email', { min: 5, max: 120 }).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad('Enter a valid email address.');
  await D.query('INSERT INTO subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING', [email]);
  res.status(201).json({ ok: true });
}));

/* ---------- Order notifications (email + webhook, both optional) ---------- */
let mailer = null;
if (process.env.SMTP_HOST) {
  try {
    const nm = await import('nodemailer');
    mailer = nm.default.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    });
  } catch (e) { console.error('Email disabled:', e.message); }
}

/** Telegram: create a bot with @BotFather, then set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID. */
async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return false;
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: text.slice(0, 3900), disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) throw new Error(`Telegram responded ${r.status}`);
  return true;
}

function alertChannels() {
  return {
    email: Boolean(mailer && process.env.OWNER_EMAIL),
    customerEmail: Boolean(mailer),
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
    webhook: Boolean(process.env.ORDER_WEBHOOK_URL)
  };
}

async function notifyOrder(o, settings) {
  const money = (n) => `${settings.currency} ${Number(n).toLocaleString('en-US')}`;
  const itemsText = o.lines.map((l) => `  ${l.qty} x ${l.name} (${l.size})  ${money(l.price * l.qty)}`).join('\n');
  const summary = `Order ${o.ref}\n\n${itemsText}\n\nSubtotal: ${money(o.subtotal)}\nDiscount: ${money(o.discount)}\nShipping: ${money(o.shipping)}\n${o.giftWrap ? `Gift wrap: ${money(o.giftFee)}\nGift message: ${o.giftNote || '-'}\n` : ''}Total: ${money(o.total)}\nPayment: ${o.payment}`;
  const details = `${summary}\n\nCustomer: ${o.customer.name}\nPhone: ${o.customer.phone}\nEmail: ${o.customer.email || '-'}\nAddress: ${o.customer.address}, ${o.customer.city}\nNotes: ${o.customer.notes || '-'}`;
  const from = process.env.MAIL_FROM || process.env.SMTP_USER;

  const jobs = [];
  if (mailer && process.env.OWNER_EMAIL) {
    jobs.push(['owner email', () => mailer.sendMail({ from, to: process.env.OWNER_EMAIL, subject: `New order ${o.ref} (${money(o.total)})`, text: details })]);
  }
  if (mailer && o.customer.email) {
    const pay = o.payment === 'Bank transfer' ? `\n\nBank transfer details:\n${settings.bankDetails}\n` : '';
    jobs.push(['customer email', () => mailer.sendMail({
      from, to: o.customer.email, subject: `Your ${settings.storeName} order ${o.ref}`,
      text: `Thank you, ${o.customer.name.split(/\s+/)[0]}.\n\nWe received your order.\n\n${summary}${pay}\nDelivering to: ${o.customer.address}, ${o.customer.city}\n\nWe will confirm it shortly.`
    })]);
  }
  if (alertChannels().telegram) jobs.push(['telegram', () => sendTelegram(`New order ${o.ref}\n\n${details}`)]);
  if (process.env.ORDER_WEBHOOK_URL) {
    jobs.push(['webhook', async () => {
      const r = await fetch(process.env.ORDER_WEBHOOK_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'order.created', ref: o.ref, total: o.total, payment: o.payment, customer: o.customer, items: o.lines }),
        signal: AbortSignal.timeout(8000)
      });
      if (!r.ok) throw new Error(`Webhook responded ${r.status}`);
    }]);
  }
  // One failing channel must not stop the others.
  const results = await Promise.allSettled(jobs.map(([, fn]) => fn()));
  results.forEach((r, i) => { if (r.status === 'rejected') console.error(`Alert via ${jobs[i][0]} failed:`, r.reason?.message); });
}

/* ---------- Photo uploads (stored in the database, served from /api/img) ---------- */
const IMAGE_TYPES = { 'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8, 'image/png': (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  'image/webp': (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' };

app.get('/api/img/:id', ah(async (req, res) => {
  if (!/^[a-f0-9]{24}$/.test(req.params.id)) throw new HttpError(404, 'Not found.');
  const [row] = await D.query('SELECT mime, data FROM uploads WHERE id = $1', [req.params.id]);
  if (!row) throw new HttpError(404, 'Not found.');
  res.set({ 'Content-Type': row.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'" });
  res.send(Buffer.from(row.data));
}));

/* ---------- Admin API ---------- */
app.post('/api/admin/login', (req, res) => {
  if (limited(`login:${req.ip}`, 6, 900_000)) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
  const pw = String(req.body?.password || '');
  const ok = crypto.timingSafeEqual(sha(pw), sha(ADMIN_PASSWORD));
  if (!ok) throw new HttpError(401, 'Wrong password.');
  const secure = (PROD || req.secure) ? '; Secure' : '';
  res.set('Set-Cookie', `noor_admin=${encodeURIComponent(makeToken())}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${12 * 3600}${secure}`);
  res.json({ ok: true });
});
app.post('/api/admin/logout', (req, res) => {
  res.set('Set-Cookie', 'noor_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  res.json({ ok: true });
});

const admin = express.Router();
admin.use(requireAdmin);
app.use('/api/admin', admin);

admin.get('/me', (req, res) => res.json({ ok: true }));

admin.post('/upload', express.raw({ type: Object.keys(IMAGE_TYPES), limit: '3mb' }), ah(async (req, res) => {
  const mime = (req.get('content-type') || '').split(';')[0].trim();
  const body = req.body;
  if (!IMAGE_TYPES[mime] || !Buffer.isBuffer(body) || body.length < 100) throw new HttpError(400, 'Upload a JPG, PNG or WebP photo.');
  if (!IMAGE_TYPES[mime](body)) throw new HttpError(400, 'That file is not a valid image.');
  const id = crypto.randomBytes(12).toString('hex');
  await D.query('INSERT INTO uploads (id, mime, data) VALUES ($1, $2, $3)', [id, mime, body]);
  res.status(201).json({ url: `/api/img/${id}` });
}));

admin.get('/alerts', (req, res) => res.json(alertChannels()));
admin.post('/alerts/test', ah(async (req, res) => {
  const ch = alertChannels();
  const sent = [];
  const errors = [];
  const settings = await D.getSettings();
  const text = `Test alert from ${settings.storeName}. New orders will arrive here.`;
  if (ch.telegram) { try { await sendTelegram(text); sent.push('Telegram'); } catch (e) { errors.push(`Telegram: ${e.message}`); } }
  if (ch.email) { try { await mailer.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: process.env.OWNER_EMAIL, subject: 'Test alert', text }); sent.push('Email'); } catch (e) { errors.push(`Email: ${e.message}`); } }
  if (ch.webhook) { try { const r = await fetch(process.env.ORDER_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: 'test' }), signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`status ${r.status}`); sent.push('Webhook'); } catch (e) { errors.push(`Webhook: ${e.message}`); } }
  if (!sent.length && !errors.length) throw new HttpError(400, 'No alert channel is set up yet.');
  res.json({ sent, errors });
}));

admin.get('/stats', ah(async (req, res) => {
  const off = Number((await D.getSettings()).tzOffset) || 0;
  const [today] = await D.query(
    `SELECT COUNT(*)::int AS n, COALESCE(SUM(total),0)::int AS revenue FROM orders
     WHERE status <> 'cancelled'
       AND ((created_at AT TIME ZONE 'UTC') + $1::float8 * interval '1 hour')::date = ((now() AT TIME ZONE 'UTC') + $1::float8 * interval '1 hour')::date`, [off]);
  const [totals] = await D.query("SELECT COUNT(*)::int AS n, COALESCE(SUM(total),0)::int AS revenue FROM orders WHERE status <> 'cancelled'");
  const [{ n: pending }] = await D.query("SELECT COUNT(*)::int AS n FROM orders WHERE status = 'pending'");
  const low = await D.query(`SELECT p.name, v.label, v.stock FROM variants v JOIN products p ON p.id = v.product_id
    WHERE p.active = 1 AND v.stock <= 5 ORDER BY v.stock, p.name`);
  res.json({ today, totals, pending, low });
}));

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const orderOut = (o) => ({ ...o, paid: !!o.paid, created_at: iso(o.created_at) });

admin.get('/orders', ah(async (req, res) => {
  const status = STATUSES.includes(req.query.status) ? req.query.status : '';
  const q = String(req.query.q || '').trim().slice(0, 60);
  const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
  const offset = Math.max(0, Number(req.query.offset) || 0);
  const rows = await D.query(
    `SELECT o.*, (SELECT COALESCE(SUM(qty),0)::int FROM order_items WHERE order_id = o.id) AS item_count
     FROM orders o
     WHERE ($1 = '' OR o.status = $1) AND ($2 = '' OR o.ref ILIKE $3 OR o.name ILIKE $3 OR o.phone ILIKE $3 OR o.city ILIKE $3)
     ORDER BY o.id DESC LIMIT $4 OFFSET $5`, [status, q, like, limit, offset]);
  res.json(rows.map(orderOut));
}));

admin.get('/orders/:id', ah(async (req, res) => {
  const id = int(req.params.id, 'Order', { min: 1, max: 2_000_000_000 });
  const [o] = await D.query('SELECT * FROM orders WHERE id = $1', [id]);
  if (!o) throw new HttpError(404, 'Order not found.');
  const items = await D.query('SELECT name, size, qty, unit_price FROM order_items WHERE order_id = $1', [o.id]);
  res.json({ ...orderOut(o), items });
}));

admin.patch('/orders/:id', ah(async (req, res) => {
  const id = int(req.params.id, 'Order', { min: 1, max: 2_000_000_000 });
  const b = req.body || {};
  await D.tx(async (db) => {
    const [o] = await db.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id]);
    if (!o) throw new HttpError(404, 'Order not found.');
    let status = o.status;
    if (b.status !== undefined) {
      if (!STATUSES.includes(b.status)) throw bad('Unknown status.');
      if (o.status === 'cancelled' && b.status !== 'cancelled') throw new HttpError(409, 'A cancelled order cannot be reopened. Ask the customer to place a new order.');
      if (b.status === 'cancelled' && o.status !== 'cancelled') {
        // Put the stock back.
        for (const it of await db.query('SELECT variant_id, qty FROM order_items WHERE order_id = $1', [id])) {
          if (it.variant_id) await db.query('UPDATE variants SET stock = stock + $1 WHERE id = $2', [it.qty, it.variant_id]);
        }
      }
      status = b.status;
    }
    const paid = b.paid === undefined ? o.paid : (b.paid ? 1 : 0);
    const note = b.admin_note === undefined ? o.admin_note : str(b.admin_note, 'Note', { max: 500 });
    await db.query('UPDATE orders SET status = $1, paid = $2, admin_note = $3 WHERE id = $4', [status, paid, note, id]);
  });
  res.json({ ok: true });
}));

admin.get('/orders.csv', ah(async (req, res) => {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = await D.query('SELECT * FROM orders ORDER BY id DESC');
  const items = await D.query('SELECT order_id, name, size, qty FROM order_items');
  const by = new Map();
  for (const i of items) { if (!by.has(i.order_id)) by.set(i.order_id, []); by.get(i.order_id).push(`${i.qty} x ${i.name} (${i.size})`); }
  const head = ['Order', 'Date (UTC)', 'Status', 'Paid', 'Name', 'Phone', 'Email', 'Address', 'City', 'Items', 'Subtotal', 'Discount', 'Shipping', 'Gift wrap', 'Gift message', 'Total', 'Payment', 'Promo', 'Customer note', 'Admin note'];
  const lines = [head.map(cell).join(',')];
  for (const o of rows) {
    lines.push([o.ref, iso(o.created_at), o.status, o.paid ? 'yes' : 'no', o.name, o.phone, o.email, o.address, o.city, (by.get(o.id) || []).join('; '),
      o.subtotal, o.discount, o.shipping, o.gift_fee, o.gift_note, o.total, o.payment, o.promo, o.notes, o.admin_note].map(cell).join(','));
  }
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="orders.csv"' });
  res.send('\ufeff' + lines.join('\r\n'));
}));

/* Products */
const SHAPES = ['rect', 'tall', 'flask', 'round', 'vials'];
const OCC = ['day', 'evening'];

function list(v, label, maxItems, maxLen) {
  const arr = Array.isArray(v) ? v : String(v || '').split(',');
  const out = arr.map((x) => String(x).trim()).filter(Boolean);
  if (out.length > maxItems) throw bad(`${label}: at most ${maxItems} entries.`);
  for (const x of out) if (x.length > maxLen || x.includes(',')) throw bad(`${label}: entries must be short and cannot contain commas.`);
  return out;
}

function normalizeProduct(b, id) {
  const color = String(b.color || '#8B5FA8'), cap = String(b.cap || '#3D2D5C');
  if (!/^#[0-9a-fA-F]{6}$/.test(color) || !/^#[0-9a-fA-F]{6}$/.test(cap)) throw bad('Colours must look like #A1B2C3.');
  const shape = String(b.shape || 'rect');
  if (!SHAPES.includes(shape)) throw bad('Unknown bottle shape.');
  const image = str(b.image, 'Image link', { max: 500 });
  if (image && !/^(https:\/\/|\/)/.test(image)) throw bad('Image link must start with https:// or /.');
  const sizes = Array.isArray(b.sizes) ? b.sizes : [];
  if (sizes.length < 1 || sizes.length > 6) throw bad('Add between 1 and 6 sizes.');
  const seen = new Set();
  const cleanSizes = sizes.map((s) => {
    const label = str(s.label, 'Size name', { min: 1, max: 40 });
    if (seen.has(label.toLowerCase())) throw bad(`Size "${label}" is listed twice.`);
    seen.add(label.toLowerCase());
    return { label, price: int(s.price, `Price for ${label}`, { max: 10_000_000 }), stock: int(s.stock, `Stock for ${label}`, { max: 100_000 }) };
  });
  return {
    id,
    brand: str(b.brand, 'Brand', { max: 60 }) || 'Noor',
    name: str(b.name, 'Name', { min: 2, max: 80 }),
    family: str(b.family, 'Family', { min: 2, max: 30 }),
    gender: ['Women', 'Men', 'Unisex'].includes(b.gender) ? b.gender : 'Unisex',
    description: str(b.description, 'Description', { max: 600 }),
    color, cap, shape, image,
    notes: {
      top: list(b.notesTop, 'Top notes', 8, 30),
      heart: list(b.notesHeart, 'Heart notes', 8, 30),
      base: list(b.notesBase, 'Base notes', 8, 30)
    },
    occ: list(b.occ, 'Occasions', 2, 10).filter((x) => OCC.includes(x)),
    intensity: int(b.intensity ?? 2, 'Strength', { min: 1, max: 3 }),
    longevity: int(b.longevity ?? 3, 'Longevity', { min: 1, max: 5 }),
    projection: int(b.projection ?? 3, 'Projection', { min: 1, max: 5 }),
    isSet: !!b.isSet,
    active: b.active !== false,
    sort: int(b.sort ?? 0, 'Order', { min: 0, max: 10000 }),
    sizes: cleanSizes
  };
}

admin.get('/products', ah(async (req, res) => res.json(await D.listProducts())));

admin.post('/products', ah(async (req, res) => {
  const name = str(req.body?.name, 'Name', { min: 2, max: 80 });
  const p = normalizeProduct(req.body, await D.uniqueSlug(name));
  await D.saveProduct(p);
  res.status(201).json(await D.getProduct(p.id));
}));

admin.put('/products/:id', ah(async (req, res) => {
  if (!(await D.getProduct(req.params.id))) throw new HttpError(404, 'Product not found.');
  const p = normalizeProduct(req.body || {}, req.params.id);
  await D.saveProduct(p);
  res.json(await D.getProduct(p.id));
}));

admin.delete('/products/:id', ah(async (req, res) => {
  if (!(await D.deleteProduct(req.params.id))) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true });
}));

/* Promo codes */
admin.get('/promos', ah(async (req, res) => {
  res.json((await D.query('SELECT code, percent, active, uses, max_uses FROM promos ORDER BY code')).map((p) => ({ ...p, active: !!p.active })));
}));
admin.put('/promos/:code', ah(async (req, res) => {
  const code = str(req.params.code, 'Code', { min: 2, max: 40 }).toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(code)) throw bad('Codes can use letters, numbers, dash and underscore.');
  const percent = int(req.body?.percent, 'Discount', { min: 1, max: 90 });
  const maxUses = int(req.body?.max_uses ?? 0, 'Maximum uses', { min: 0, max: 1_000_000 });
  const active = req.body?.active === false ? 0 : 1;
  await D.query(`INSERT INTO promos (code, percent, active, max_uses) VALUES ($1,$2,$3,$4)
    ON CONFLICT (code) DO UPDATE SET percent = EXCLUDED.percent, active = EXCLUDED.active, max_uses = EXCLUDED.max_uses`,
  [code, percent, active, maxUses]);
  res.json({ ok: true });
}));
admin.delete('/promos/:code', ah(async (req, res) => {
  await D.query('DELETE FROM promos WHERE code = $1', [String(req.params.code).toUpperCase()]);
  res.json({ ok: true });
}));

/* Reviews and subscribers */
admin.get('/reviews', ah(async (req, res) => {
  const rows = await D.query(`SELECT r.id, r.product_id, p.name AS product, r.name, r.rating, r.title, r.body, r.verified, r.approved, r.created_at
    FROM reviews r LEFT JOIN products p ON p.id = r.product_id ORDER BY r.approved, r.id DESC LIMIT 200`);
  res.json(rows.map((r) => ({ ...r, verified: !!r.verified, approved: !!r.approved, created_at: iso(r.created_at) })));
}));
admin.patch('/reviews/:id', ah(async (req, res) => {
  const id = int(req.params.id, 'Review', { min: 1, max: 2_000_000_000 });
  await D.query('UPDATE reviews SET approved = $1 WHERE id = $2', [req.body?.approved ? 1 : 0, id]);
  res.json({ ok: true });
}));
admin.delete('/reviews/:id', ah(async (req, res) => {
  const id = int(req.params.id, 'Review', { min: 1, max: 2_000_000_000 });
  await D.query('DELETE FROM reviews WHERE id = $1', [id]);
  res.json({ ok: true });
}));
admin.get('/subscribers', ah(async (req, res) => {
  const rows = await D.query('SELECT email, created_at FROM subscribers ORDER BY created_at DESC LIMIT 1000');
  res.json(rows.map((r) => ({ email: r.email, created_at: iso(r.created_at) })));
}));
admin.delete('/subscribers/:email', ah(async (req, res) => {
  await D.query('DELETE FROM subscribers WHERE email = $1', [String(req.params.email).toLowerCase()]);
  res.json({ ok: true });
}));

/* Settings */
admin.get('/settings', ah(async (req, res) => res.json(await D.getSettings())));
admin.put('/settings', ah(async (req, res) => {
  const b = req.body || {};
  const next = {
    storeName: str(b.storeName, 'Store name', { min: 2, max: 60 }),
    currency: str(b.currency, 'Currency label', { min: 1, max: 6 }),
    shippingFee: String(int(b.shippingFee, 'Shipping fee', { max: 1_000_000 })),
    freeShippingOver: String(int(b.freeShippingOver, 'Free shipping threshold', { max: 100_000_000 })),
    contactEmail: str(b.contactEmail, 'Contact email', { max: 120 }),
    contactPhone: str(b.contactPhone, 'Contact phone', { max: 40 }),
    whatsapp: digits(b.whatsapp).slice(0, 15),
    hours: str(b.hours, 'Opening hours', { max: 120 }),
    announcement: str(b.announcement, 'Announcement', { max: 160 }),
    bankDetails: str(b.bankDetails, 'Bank details', { max: 600 }),
    giftWrapFee: String(int(b.giftWrapFee ?? 0, 'Gift wrap fee', { max: 100_000 })),
    returnsPolicy: str(b.returnsPolicy, 'Returns policy', { max: 1500 }),
    authenticityText: str(b.authenticityText, 'Authenticity promise', { max: 1500 }),
    tzOffset: String(Number(b.tzOffset) >= -12 && Number(b.tzOffset) <= 14 ? Number(b.tzOffset) : 0)
  };
  await D.setSettings(next);
  res.json({ ok: true });
}));

app.all('/api/*', (req, res) => res.status(404).json({ error: 'Not found.' }));

/* ---------- Static files (local and container hosting; Vercel serves /public itself) ---------- */
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: PROD ? '1h' : 0, index: 'index.html' }));

/* ---------- Errors ---------- */
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  if (err.code === 'NO_DATABASE') return res.status(503).json({ error: 'The store database is not connected yet. Please check back shortly.' });
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

export default app;
