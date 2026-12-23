// Data layer.
//  - With DATABASE_URL set (Vercel + Neon, Railway, Render, any Postgres): uses that Postgres database.
//  - Without it (your own computer): uses PGlite, a real Postgres that stores its files in ./data. Nothing to install.
import fs from 'node:fs';
import path from 'node:path';
import { SEED_PRODUCTS, SEED_PROMOS, DEFAULT_SETTINGS } from './seed.js';
import { NOOR_PHOTOS, DESIGNER_PRODUCTS } from './catalog.js';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
export const usingPostgres = Boolean(DATABASE_URL);

/* ---------- Driver ---------- */
async function makeDriver() {
  if (DATABASE_URL) {
    const pg = (await import('pg')).default;
    const pool = new pg.Pool({ connectionString: DATABASE_URL, max: Number(process.env.PG_POOL_MAX) || 3 });
    pool.on('error', (e) => console.error('Database pool error:', e.message));
    return {
      query: async (sql, params = []) => (await pool.query(sql, params)).rows,
      exec: async (sql) => { await pool.query(sql); },
      tx: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query('BEGIN');
          const out = await fn({ query: async (sql, params = []) => (await c.query(sql, params)).rows });
          await c.query('COMMIT');
          return out;
        } catch (err) {
          try { await c.query('ROLLBACK'); } catch { /* connection already gone */ }
          throw err;
        } finally { c.release(); }
      }
    };
  }
  if (process.env.VERCEL) { const e = new Error('DATABASE_URL is not set. Add a Postgres database to this Vercel project (Storage tab) and redeploy.'); e.code = 'NO_DATABASE'; throw e; }
  const mod = '@electric-sql/pglite'; // loaded by name so hosted deployments never bundle it
  const { PGlite } = await import(/* webpackIgnore: true */ mod);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const lite = new PGlite(path.join(DATA_DIR, 'pglite'));
  await lite.waitReady;
  return {
    query: async (sql, params = []) => (await lite.query(sql, params)).rows,
    exec: async (sql) => { await lite.exec(sql); },
    tx: (fn) => lite.transaction((t) => fn({ query: async (sql, params = []) => (await t.query(sql, params)).rows }))
  };
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL DEFAULT 'Noor',
  name TEXT NOT NULL,
  family TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'Unisex',
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#8B5FA8',
  cap TEXT NOT NULL DEFAULT '#3D2D5C',
  shape TEXT NOT NULL DEFAULT 'rect',
  image TEXT NOT NULL DEFAULT '',
  notes_top TEXT NOT NULL DEFAULT '',
  notes_heart TEXT NOT NULL DEFAULT '',
  notes_base TEXT NOT NULL DEFAULT '',
  occ TEXT NOT NULL DEFAULT 'day,evening',
  intensity INTEGER NOT NULL DEFAULT 2,
  longevity INTEGER NOT NULL DEFAULT 3,
  projection INTEGER NOT NULL DEFAULT 3,
  is_set INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS variants (
  id SERIAL PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sort INTEGER NOT NULL DEFAULT 0,
  UNIQUE (product_id, label)
);
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'pending',
  paid INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  payment TEXT NOT NULL,
  promo TEXT NOT NULL DEFAULT '',
  subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL DEFAULT 0,
  shipping INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  admin_note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  variant_id INTEGER,
  name TEXT NOT NULL,
  size TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  qty INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS promos (
  code TEXT PRIMARY KEY,
  percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 90),
  active INTEGER NOT NULL DEFAULT 1,
  uses INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
ALTER TABLE products ADD COLUMN IF NOT EXISTS brand TEXT NOT NULL DEFAULT 'Noor';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gift_wrap INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gift_fee INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gift_note TEXT NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  approved INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, approved);
CREATE TABLE IF NOT EXISTS subscribers (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
`;

/* ---------- Product saving (runs inside a transaction) ---------- */
async function saveProductWith(c, p) {
  await c.query(
    `INSERT INTO products (id, brand, name, family, gender, description, color, cap, shape, image,
       notes_top, notes_heart, notes_base, occ, intensity, longevity, projection, is_set, active, sort)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
     ON CONFLICT (id) DO UPDATE SET brand=EXCLUDED.brand, name=EXCLUDED.name, family=EXCLUDED.family, gender=EXCLUDED.gender,
       description=EXCLUDED.description, color=EXCLUDED.color, cap=EXCLUDED.cap, shape=EXCLUDED.shape, image=EXCLUDED.image,
       notes_top=EXCLUDED.notes_top, notes_heart=EXCLUDED.notes_heart, notes_base=EXCLUDED.notes_base, occ=EXCLUDED.occ,
       intensity=EXCLUDED.intensity, longevity=EXCLUDED.longevity, projection=EXCLUDED.projection,
       is_set=EXCLUDED.is_set, active=EXCLUDED.active, sort=EXCLUDED.sort`,
    [p.id, p.brand || 'Noor', p.name, p.family, p.gender, p.description, p.color, p.cap, p.shape, p.image,
      p.notes.top.join(', '), p.notes.heart.join(', '), p.notes.base.join(', '), p.occ.join(','),
      p.intensity, p.longevity, p.projection, p.isSet ? 1 : 0, p.active ? 1 : 0, p.sort]
  );
  // Sync sizes by label: update existing, insert new, remove the ones that were dropped.
  const keep = new Set(p.sizes.map((s) => s.label));
  for (const v of await c.query('SELECT id, label FROM variants WHERE product_id = $1', [p.id])) {
    if (!keep.has(v.label)) await c.query('DELETE FROM variants WHERE id = $1', [v.id]);
  }
  let i = 0;
  for (const s of p.sizes) {
    await c.query(
      `INSERT INTO variants (product_id, label, price, stock, sort) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (product_id, label) DO UPDATE SET price=EXCLUDED.price, stock=EXCLUDED.stock, sort=EXCLUDED.sort`,
      [p.id, s.label, s.price, s.stock, i++]
    );
  }
}

/* ---------- Start-up: create tables, seed on first run ---------- */
let driver;
let starting;

async function init() {
  driver = await makeDriver();
  try { await driver.exec(SCHEMA); } catch (e) {
    // Two cold starts can race to create the tables; the second one simply retries.
    await new Promise((r) => setTimeout(r, 400));
    await driver.exec(SCHEMA);
  }
  const n = (await driver.query('SELECT COUNT(*)::int AS n FROM products'))[0].n;
  if (n === 0) {
    let i = 0;
    for (const p of SEED_PRODUCTS) {
      await driver.tx((c) => saveProductWith(c, { gender: 'Unisex', image: '', isSet: false, active: true, sort: i, ...p }));
      i++;
    }
    for (const pr of SEED_PROMOS) {
      await driver.query('INSERT INTO promos (code, percent, max_uses) VALUES ($1,$2,$3) ON CONFLICT (code) DO NOTHING', [pr.code, pr.percent, pr.maxUses || 0]);
    }
    console.log(`Seeded ${SEED_PRODUCTS.length} starter products.`);
  }
  await catalogV2();
}

// One-time upgrade: photos for the Noor line and the Designer catalogue.
// A settings flag makes sure products you delete later are not brought back.
async function catalogV2() {
  if ((await driver.query("SELECT 1 FROM settings WHERE key = '_catalog_v2'")).length) return;
  await driver.tx(async (c) => {
    for (const [id, url] of Object.entries(NOOR_PHOTOS)) {
      await c.query("UPDATE products SET image = $2 WHERE id = $1 AND image = ''", [id, url]);
    }
    const [{ n }] = await c.query('SELECT COALESCE(MAX(sort), 0)::int AS n FROM products');
    let i = n + 1;
    for (const p of DESIGNER_PRODUCTS) {
      if ((await c.query('SELECT 1 FROM products WHERE id = $1', [p.id])).length) continue;
      await saveProductWith(c, { image: '', isSet: false, active: true, sort: i++, ...p });
    }
    await c.query("INSERT INTO settings (key, value) VALUES ('_catalog_v2', '1') ON CONFLICT (key) DO NOTHING");
  });
}

export function ready() {
  if (!starting) starting = init().catch((e) => { starting = null; throw e; });
  return starting;
}

export async function query(sql, params = []) { await ready(); return driver.query(sql, params); }
export async function tx(fn) { await ready(); return driver.tx(fn); }

/* ---------- Settings ---------- */
export async function getSettings() {
  const out = { ...DEFAULT_SETTINGS };
  for (const r of await query("SELECT key, value FROM settings WHERE key NOT LIKE '\\_%'")) out[r.key] = r.value;
  return out;
}
export async function setSettings(obj) {
  await tx(async (c) => {
    for (const [k, v] of Object.entries(obj)) {
      await c.query('INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [k, String(v)]);
    }
  });
}

/* ---------- Products ---------- */
const csv = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

function mapProduct(r, variants) {
  return {
    id: r.id, brand: r.brand, name: r.name, family: r.family, gender: r.gender, description: r.description,
    color: r.color, cap: r.cap, shape: r.shape, image: r.image,
    notes: { top: csv(r.notes_top), heart: csv(r.notes_heart), base: csv(r.notes_base) },
    occ: csv(r.occ), intensity: r.intensity, longevity: r.longevity, projection: r.projection,
    isSet: !!r.is_set, active: !!r.active, sort: r.sort,
    sizes: variants.map((v) => ({ id: v.id, label: v.label, price: v.price, stock: v.stock }))
  };
}

export async function listProducts({ onlyActive = false } = {}) {
  const rows = await query(`SELECT * FROM products ${onlyActive ? 'WHERE active = 1' : ''} ORDER BY sort, id`);
  const vars = await query('SELECT * FROM variants ORDER BY product_id, sort, id');
  const by = new Map();
  for (const v of vars) { if (!by.has(v.product_id)) by.set(v.product_id, []); by.get(v.product_id).push(v); }
  return rows.map((r) => mapProduct(r, by.get(r.id) || []));
}

export async function getProduct(id) {
  const [r] = await query('SELECT * FROM products WHERE id = $1', [id]);
  if (!r) return null;
  return mapProduct(r, await query('SELECT * FROM variants WHERE product_id = $1 ORDER BY sort, id', [id]));
}

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 50) || 'product';

export async function uniqueSlug(name) {
  const base = slugify(name);
  let id = base, n = 2;
  while ((await query('SELECT 1 FROM products WHERE id = $1', [id])).length) id = `${base}-${n++}`;
  return id;
}

// p is already validated by the server (see normalizeProduct in app.js).
export async function saveProduct(p) {
  await tx((c) => saveProductWith(c, p));
  return p.id;
}

export async function deleteProduct(id) {
  return (await query('DELETE FROM products WHERE id = $1 RETURNING id', [id])).length > 0;
}

/* ---------- Reviews ---------- */
export async function listReviews(productId) {
  const rows = await query('SELECT id, name, rating, title, body, verified, created_at FROM reviews WHERE product_id = $1 AND approved = 1 ORDER BY id DESC LIMIT 50', [productId]);
  const [st] = await query('SELECT COUNT(*)::int AS n, COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float8 AS avg FROM reviews WHERE product_id = $1 AND approved = 1', [productId]);
  return {
    count: st.n, average: st.avg,
    items: rows.map((r) => ({ id: r.id, name: r.name, rating: r.rating, title: r.title, body: r.body, verified: !!r.verified, date: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at }))
  };
}
