import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { SEED_PRODUCTS, SEED_PROMOS, DEFAULT_SETTINGS } from './seed.js';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'store.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

db.exec(`
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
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
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sort INTEGER NOT NULL DEFAULT 0,
  UNIQUE (product_id, label)
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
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
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
`);

export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* already rolled back */ }
    throw err;
  }
}

/* ---------- Settings ---------- */
export function getSettings() {
  const out = { ...DEFAULT_SETTINGS };
  for (const r of db.prepare('SELECT key, value FROM settings').all()) out[r.key] = r.value;
  return out;
}
export function setSettings(obj) {
  const up = db.prepare('INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  tx(() => { for (const [k, v] of Object.entries(obj)) up.run(k, String(v)); });
}

/* ---------- Products ---------- */
const csv = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

function mapProduct(r, variants) {
  return {
    id: r.id, name: r.name, family: r.family, gender: r.gender, description: r.description,
    color: r.color, cap: r.cap, shape: r.shape, image: r.image,
    notes: { top: csv(r.notes_top), heart: csv(r.notes_heart), base: csv(r.notes_base) },
    occ: csv(r.occ), intensity: r.intensity, longevity: r.longevity, projection: r.projection,
    isSet: !!r.is_set, active: !!r.active, sort: r.sort,
    sizes: variants.map((v) => ({ id: v.id, label: v.label, price: v.price, stock: v.stock }))
  };
}

export function listProducts({ onlyActive = false } = {}) {
  const rows = db.prepare(`SELECT * FROM products ${onlyActive ? 'WHERE active = 1' : ''} ORDER BY sort, rowid`).all();
  const vars = db.prepare('SELECT * FROM variants ORDER BY product_id, sort, id').all();
  const by = new Map();
  for (const v of vars) { if (!by.has(v.product_id)) by.set(v.product_id, []); by.get(v.product_id).push(v); }
  return rows.map((r) => mapProduct(r, by.get(r.id) || []));
}

export function getProduct(id) {
  const r = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!r) return null;
  return mapProduct(r, db.prepare('SELECT * FROM variants WHERE product_id = ? ORDER BY sort, id').all(id));
}

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 50) || 'product';

export function uniqueSlug(name) {
  const base = slugify(name);
  let id = base, n = 2;
  while (db.prepare('SELECT 1 FROM products WHERE id = ?').get(id)) id = `${base}-${n++}`;
  return id;
}

// p is already validated by the server (see normalizeProduct in server.js).
export function saveProduct(p) {
  return tx(() => {
    const exists = db.prepare('SELECT 1 FROM products WHERE id = ?').get(p.id);
    const vals = [p.name, p.family, p.gender, p.description, p.color, p.cap, p.shape, p.image,
      p.notes.top.join(', '), p.notes.heart.join(', '), p.notes.base.join(', '), p.occ.join(','),
      p.intensity, p.longevity, p.projection, p.isSet ? 1 : 0, p.active ? 1 : 0, p.sort];
    if (exists) {
      db.prepare(`UPDATE products SET name=?, family=?, gender=?, description=?, color=?, cap=?, shape=?, image=?,
        notes_top=?, notes_heart=?, notes_base=?, occ=?, intensity=?, longevity=?, projection=?, is_set=?, active=?, sort=?
        WHERE id=?`).run(...vals, p.id);
    } else {
      db.prepare(`INSERT INTO products (name, family, gender, description, color, cap, shape, image,
        notes_top, notes_heart, notes_base, occ, intensity, longevity, projection, is_set, active, sort, id)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(...vals, p.id);
    }
    // Sync sizes by label: update existing, insert new, remove the ones that were dropped.
    const keep = new Set(p.sizes.map((s) => s.label));
    for (const v of db.prepare('SELECT id, label FROM variants WHERE product_id = ?').all(p.id)) {
      if (!keep.has(v.label)) db.prepare('DELETE FROM variants WHERE id = ?').run(v.id);
    }
    p.sizes.forEach((s, i) => {
      const cur = db.prepare('SELECT id FROM variants WHERE product_id = ? AND label = ?').get(p.id, s.label);
      if (cur) db.prepare('UPDATE variants SET price=?, stock=?, sort=? WHERE id=?').run(s.price, s.stock, i, cur.id);
      else db.prepare('INSERT INTO variants (product_id, label, price, stock, sort) VALUES (?,?,?,?,?)').run(p.id, s.label, s.price, s.stock, i);
    });
    return p.id;
  });
}

export function deleteProduct(id) {
  return db.prepare('DELETE FROM products WHERE id = ?').run(id).changes > 0;
}

/* ---------- First-run seed ---------- */
if (db.prepare('SELECT COUNT(*) AS n FROM products').get().n === 0) {
  SEED_PRODUCTS.forEach((p, i) => saveProduct({
    gender: 'Unisex', image: '', isSet: false, active: true, sort: i, ...p,
    notes: p.notes
  }));
  for (const pr of SEED_PROMOS) {
    db.prepare('INSERT OR IGNORE INTO promos (code, percent, max_uses) VALUES (?, ?, ?)').run(pr.code, pr.percent, pr.maxUses || 0);
  }
  console.log(`Seeded ${SEED_PRODUCTS.length} starter products.`);
}
