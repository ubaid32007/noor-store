import './env.js';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  db, tx, DATA_DIR, getSettings, setSettings,
  listProducts, getProduct, saveProduct, deleteProduct, uniqueSlug
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

/* ---------- Small helpers ---------- */
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (msg) => new HttpError(400, msg);

function str(v, label, { min = 0, max = 200 } = {}) {
  const s = (v == null ? '' : String(v)).trim();
  if (s.length < min) throw bad(`${label} is required.`);
  if (s.length > max) throw bad(`${label} is too long (max ${max} characters).`);
  return s;
}
function int(v, label, { min = 0, max = 10_000_000 } = {}) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${label} must be a whole number between ${min} and ${max}.`);
  return n;
}
const sqlTime = (t) => (t ? t.replace(' ', 'T') + 'Z' : t);
const digits = (s) => String(s || '').replace(/\D/g, '');

/* ---------- Rate limiting (in memory, per IP) ---------- */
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
  if (PROD) { console.error('ADMIN_PASSWORD must be set when NODE_ENV=production.'); process.exit(1); }
  ADMIN_PASSWORD = crypto.randomBytes(6).toString('hex');
  console.log(`\n  Admin password for this run: ${ADMIN_PASSWORD}\n  Set ADMIN_PASSWORD in .env to choose your own.\n`);
} else if (ADMIN_PASSWORD.length < (PROD ? 10 : 8)) {
  console.error(`ADMIN_PASSWORD must be at least ${PROD ? 10 : 8} characters.`);
  process.exit(1);
}

function loadSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const f = path.join(DATA_DIR, '.session_secret');
  try { return fs.readFileSync(f, 'utf8').trim(); } catch {
    const s = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(f, s, { mode: 0o600 });
    return s;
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

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ')
  });
  if (PROD && req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
});
app.use(express.json({ limit: '64kb' }));

app.get('/healthz', (req, res) => res.type('text').send('ok'));

/* ---------- Public API ---------- */
function publicSettings(s) {
  return {
    storeName: s.storeName, currency: s.currency,
    shippingFee: Number(s.shippingFee) || 0, freeShippingOver: Number(s.freeShippingOver) || 0,
    contactEmail: s.contactEmail, contactPhone: s.contactPhone, whatsapp: digits(s.whatsapp),
    hours: s.hours, announcement: s.announcement
  };
}

app.get('/api/store', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const products = listProducts({ onlyActive: true }).filter((p) => p.sizes.length > 0);
  res.json({ settings: publicSettings(getSettings()), products });
});

app.post('/api/promo', (req, res) => {
  if (limited(`promo:${req.ip}`, 30, 600_000)) throw new HttpError(429, 'Too many attempts. Please wait a few minutes.');
  const code = str(req.body?.code, 'Promo code', { min: 1, max: 40 }).toUpperCase();
  const p = db.prepare('SELECT * FROM promos WHERE code = ? AND active = 1').get(code);
  if (!p || (p.max_uses > 0 && p.uses >= p.max_uses)) throw bad('That promo code is not valid.');
  res.json({ code: p.code, percent: p.percent });
});

const PAYMENTS = ['Cash on delivery', 'Bank transfer'];

function createOrder(body) {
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

  const settings = getSettings();
  const shippingFee = Number(settings.shippingFee) || 0;
  const freeOver = Number(settings.freeShippingOver) || 0;

  return tx(() => {
    const lines = [];
    let subtotal = 0;
    for (const it of merged.values()) {
      const v = db.prepare(`SELECT v.id, v.price, v.stock, v.label, p.id AS pid, p.name, p.active
        FROM variants v JOIN products p ON p.id = v.product_id WHERE p.id = ? AND v.label = ?`).get(it.id, it.size);
      if (!v || !v.active) throw new HttpError(409, 'One of the items in your bag is no longer available. Your bag has been refreshed.');
      if (v.stock < it.qty) {
        throw new HttpError(409, v.stock === 0
          ? `${v.name} (${v.label}) just sold out.`
          : `Only ${v.stock} left of ${v.name} (${v.label}). Please lower the quantity.`);
      }
      subtotal += v.price * it.qty;
      lines.push({ vid: v.id, pid: v.pid, name: v.name, size: v.label, price: v.price, qty: it.qty });
    }

    let discount = 0, promoCode = '';
    if (body.promo) {
      const code = String(body.promo).trim().toUpperCase();
      const pr = db.prepare('SELECT * FROM promos WHERE code = ? AND active = 1').get(code);
      if (!pr || (pr.max_uses > 0 && pr.uses >= pr.max_uses)) throw bad('That promo code is not valid.');
      discount = Math.round((subtotal * pr.percent) / 100);
      promoCode = pr.code;
      db.prepare('UPDATE promos SET uses = uses + 1 WHERE code = ?').run(pr.code);
    }
    const after = subtotal - discount;
    const shipping = after >= freeOver && freeOver > 0 ? 0 : shippingFee;
    const total = after + shipping;

    for (const l of lines) {
      const r = db.prepare('UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?').run(l.qty, l.vid, l.qty);
      if (r.changes !== 1) throw new HttpError(409, `${l.name} (${l.size}) just sold out.`);
    }

    let ref;
    for (let i = 0; i < 10; i++) {
      ref = `NP-${crypto.randomInt(100000, 999999)}`;
      if (!db.prepare('SELECT 1 FROM orders WHERE ref = ?').get(ref)) break;
    }
    const info = db.prepare(`INSERT INTO orders (ref, name, phone, email, address, city, notes, payment, promo, subtotal, discount, shipping, total)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(ref, customer.name, customer.phone, customer.email, customer.address, customer.city,
      customer.notes, payment, promoCode, subtotal, discount, shipping, total);
    const orderId = Number(info.lastInsertRowid);
    for (const l of lines) {
      db.prepare('INSERT INTO order_items (order_id, product_id, variant_id, name, size, unit_price, qty) VALUES (?,?,?,?,?,?,?)')
        .run(orderId, l.pid, l.vid, l.name, l.size, l.price, l.qty);
    }
    return { orderId, ref, total, subtotal, discount, shipping, payment, customer, lines };
  });
}

app.post('/api/orders', (req, res) => {
  if (limited(`order:${req.ip}`, 8, 3_600_000)) throw new HttpError(429, 'Too many orders from this connection. Please try again later.');
  const o = createOrder(req.body || {});
  const settings = getSettings();
  notifyOrder(o, settings).catch((e) => console.error('Notification failed:', e.message));
  res.status(201).json({
    ref: o.ref, total: o.total, subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, payment: o.payment,
    bankDetails: o.payment === 'Bank transfer' ? settings.bankDetails : '',
    whatsapp: digits(settings.whatsapp)
  });
});

// Customers check an order with its reference and the phone number they ordered with.
app.get('/api/track', (req, res) => {
  if (limited(`track:${req.ip}`, 20, 600_000)) throw new HttpError(429, 'Too many lookups. Please wait a few minutes.');
  const ref = String(req.query.ref || '').trim().toUpperCase();
  const phone = digits(req.query.phone);
  const o = db.prepare('SELECT * FROM orders WHERE ref = ?').get(ref);
  if (!o || phone.length < 7 || digits(o.phone).slice(-7) !== phone.slice(-7)) throw new HttpError(404, 'We could not find an order with those details.');
  const items = db.prepare('SELECT name, size, qty, unit_price FROM order_items WHERE order_id = ?').all(o.id);
  res.json({ ref: o.ref, status: o.status, paid: !!o.paid, total: o.total, createdAt: sqlTime(o.created_at), payment: o.payment, items });
});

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

async function notifyOrder(o, settings) {
  const money = (n) => `${settings.currency} ${Number(n).toLocaleString('en-US')}`;
  const itemsText = o.lines.map((l) => `  ${l.qty} x ${l.name} (${l.size})  ${money(l.price * l.qty)}`).join('\n');
  const summary = `Order ${o.ref}\n\n${itemsText}\n\nSubtotal: ${money(o.subtotal)}\nDiscount: ${money(o.discount)}\nShipping: ${money(o.shipping)}\nTotal: ${money(o.total)}\nPayment: ${o.payment}`;
  const from = process.env.MAIL_FROM || process.env.SMTP_USER;

  if (mailer && process.env.OWNER_EMAIL) {
    await mailer.sendMail({
      from, to: process.env.OWNER_EMAIL, subject: `New order ${o.ref} (${money(o.total)})`,
      text: `${summary}\n\nCustomer: ${o.customer.name}\nPhone: ${o.customer.phone}\nEmail: ${o.customer.email || '-'}\nAddress: ${o.customer.address}, ${o.customer.city}\nNotes: ${o.customer.notes || '-'}`
    });
  }
  if (mailer && o.customer.email) {
    const pay = o.payment === 'Bank transfer' ? `\n\nBank transfer details:\n${settings.bankDetails}\n` : '';
    await mailer.sendMail({
      from, to: o.customer.email, subject: `Your ${settings.storeName} order ${o.ref}`,
      text: `Thank you, ${o.customer.name.split(/\s+/)[0]}.\n\nWe received your order.\n\n${summary}${pay}\nDelivering to: ${o.customer.address}, ${o.customer.city}\n\nWe will confirm it shortly.`
    });
  }
  if (process.env.ORDER_WEBHOOK_URL) {
    const r = await fetch(process.env.ORDER_WEBHOOK_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'order.created', ref: o.ref, total: o.total, payment: o.payment, customer: o.customer, items: o.lines }),
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) throw new Error(`Webhook responded ${r.status}`);
  }
}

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

admin.get('/stats', (req, res) => {
  const off = `${Number(getSettings().tzOffset) || 0} hours`;
  const today = db.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS revenue FROM orders
    WHERE status != 'cancelled' AND date(created_at, ?) = date('now', ?)`).get(off, off);
  const totals = db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS revenue FROM orders WHERE status != 'cancelled'").get();
  const pending = db.prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'pending'").get().n;
  const low = db.prepare(`SELECT p.name, v.label, v.stock FROM variants v JOIN products p ON p.id = v.product_id
    WHERE p.active = 1 AND v.stock <= 5 ORDER BY v.stock, p.name`).all();
  res.json({ today, totals, pending, low });
});

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

admin.get('/orders', (req, res) => {
  const status = STATUSES.includes(req.query.status) ? req.query.status : '';
  const q = String(req.query.q || '').trim().slice(0, 60);
  const like = `%${q}%`;
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
  const offset = Math.max(0, Number(req.query.offset) || 0);
  const rows = db.prepare(`SELECT o.*, (SELECT COALESCE(SUM(qty),0) FROM order_items WHERE order_id = o.id) AS item_count
    FROM orders o WHERE (? = '' OR o.status = ?) AND (? = '' OR o.ref LIKE ? OR o.name LIKE ? OR o.phone LIKE ? OR o.city LIKE ?)
    ORDER BY o.id DESC LIMIT ? OFFSET ?`).all(status, status, q, like, like, like, like, limit, offset);
  res.json(rows.map((o) => ({ ...o, paid: !!o.paid, created_at: sqlTime(o.created_at) })));
});

admin.get('/orders/:id', (req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
  if (!o) throw new HttpError(404, 'Order not found.');
  const items = db.prepare('SELECT name, size, qty, unit_price FROM order_items WHERE order_id = ?').all(o.id);
  res.json({ ...o, paid: !!o.paid, created_at: sqlTime(o.created_at), items });
});

admin.patch('/orders/:id', (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  tx(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!o) throw new HttpError(404, 'Order not found.');
    let status = o.status;
    if (b.status !== undefined) {
      if (!STATUSES.includes(b.status)) throw bad('Unknown status.');
      if (o.status === 'cancelled' && b.status !== 'cancelled') throw new HttpError(409, 'A cancelled order cannot be reopened. Ask the customer to place a new order.');
      if (b.status === 'cancelled' && o.status !== 'cancelled') {
        // Put the stock back.
        for (const it of db.prepare('SELECT variant_id, qty FROM order_items WHERE order_id = ?').all(id)) {
          if (it.variant_id) db.prepare('UPDATE variants SET stock = stock + ? WHERE id = ?').run(it.qty, it.variant_id);
        }
      }
      status = b.status;
    }
    const paid = b.paid === undefined ? o.paid : (b.paid ? 1 : 0);
    const note = b.admin_note === undefined ? o.admin_note : str(b.admin_note, 'Note', { max: 500 });
    db.prepare('UPDATE orders SET status = ?, paid = ?, admin_note = ? WHERE id = ?').run(status, paid, note, id);
  });
  res.json({ ok: true });
});

admin.get('/orders.csv', (req, res) => {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  const items = db.prepare('SELECT order_id, name, size, qty FROM order_items').all();
  const by = new Map();
  for (const i of items) { if (!by.has(i.order_id)) by.set(i.order_id, []); by.get(i.order_id).push(`${i.qty} x ${i.name} (${i.size})`); }
  const head = ['Order', 'Date (UTC)', 'Status', 'Paid', 'Name', 'Phone', 'Email', 'Address', 'City', 'Items', 'Subtotal', 'Discount', 'Shipping', 'Total', 'Payment', 'Promo', 'Customer note', 'Admin note'];
  const lines = [head.map(cell).join(',')];
  for (const o of rows) {
    lines.push([o.ref, o.created_at, o.status, o.paid ? 'yes' : 'no', o.name, o.phone, o.email, o.address, o.city, (by.get(o.id) || []).join('; '),
      o.subtotal, o.discount, o.shipping, o.total, o.payment, o.promo, o.notes, o.admin_note].map(cell).join(','));
  }
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="orders.csv"' });
  res.send('\ufeff' + lines.join('\r\n'));
});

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

admin.get('/products', (req, res) => res.json(listProducts()));

admin.post('/products', (req, res) => {
  const name = str(req.body?.name, 'Name', { min: 2, max: 80 });
  const p = normalizeProduct(req.body, uniqueSlug(name));
  saveProduct(p);
  res.status(201).json(getProduct(p.id));
});

admin.put('/products/:id', (req, res) => {
  if (!getProduct(req.params.id)) throw new HttpError(404, 'Product not found.');
  const p = normalizeProduct(req.body || {}, req.params.id);
  saveProduct(p);
  res.json(getProduct(p.id));
});

admin.delete('/products/:id', (req, res) => {
  if (!deleteProduct(req.params.id)) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true });
});

/* Promo codes */
admin.get('/promos', (req, res) => {
  res.json(db.prepare('SELECT code, percent, active, uses, max_uses FROM promos ORDER BY code').all().map((p) => ({ ...p, active: !!p.active })));
});
admin.put('/promos/:code', (req, res) => {
  const code = str(req.params.code, 'Code', { min: 2, max: 40 }).toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(code)) throw bad('Codes can use letters, numbers, dash and underscore.');
  const percent = int(req.body?.percent, 'Discount', { min: 1, max: 90 });
  const maxUses = int(req.body?.max_uses ?? 0, 'Maximum uses', { min: 0, max: 1_000_000 });
  const active = req.body?.active === false ? 0 : 1;
  db.prepare(`INSERT INTO promos (code, percent, active, max_uses) VALUES (?,?,?,?)
    ON CONFLICT(code) DO UPDATE SET percent = excluded.percent, active = excluded.active, max_uses = excluded.max_uses`)
    .run(code, percent, active, maxUses);
  res.json({ ok: true });
});
admin.delete('/promos/:code', (req, res) => {
  db.prepare('DELETE FROM promos WHERE code = ?').run(String(req.params.code).toUpperCase());
  res.json({ ok: true });
});

/* Settings */
admin.get('/settings', (req, res) => res.json(getSettings()));
admin.put('/settings', (req, res) => {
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
    tzOffset: String(Number(b.tzOffset) >= -12 && Number(b.tzOffset) <= 14 ? Number(b.tzOffset) : 0)
  };
  setSettings(next);
  res.json({ ok: true });
});

app.all('/api/*', (req, res) => res.status(404).json({ error: 'Not found.' }));

/* ---------- Static files ---------- */
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: PROD ? '1h' : 0, index: 'index.html' }));

/* ---------- Errors ---------- */
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`Noor store running on http://localhost:${PORT}  (admin: /admin)`);
});
