# Noor Parfumerie: online perfume store

A complete store: customers browse and order, you manage products, stock and orders from an admin panel.

- **Storefront** at `/`: catalogue, filters, scent finder, product pages, bag, checkout, order tracking
- **Admin panel** at `/admin`: orders (status, paid, notes, CSV export), products (prices, stock, photos), promo codes, settings
- Prices, stock and discounts are checked on the server, so customers cannot change them in the browser
- Stock goes down when an order is placed and comes back if you cancel the order
- Data lives in one SQLite file (`data/store.db`). No database server to install.

## Run it on your computer

Needs Node.js 22.13 or newer.

```
npm install
cp .env.example .env      # then open .env and set ADMIN_PASSWORD
npm start
```

Open http://localhost:3000 for the store and http://localhost:3000/admin for the admin panel.
If you skip ADMIN_PASSWORD while testing, a random password is printed in the terminal.

## Put it online

Any host that runs Node and keeps a **persistent disk** works (Render, Railway, Fly.io, a VPS).
The database is a file, so without a persistent disk you would lose orders on every restart.

1. Upload this folder (or connect the repository). Start command: `npm start`.
2. Set environment variables: `NODE_ENV=production`, `ADMIN_PASSWORD` (at least 10 characters),
   `DATA_DIR` (a folder on the persistent disk, for example `/data`), `TRUST_PROXY=1`.
3. Attach the persistent disk at the `DATA_DIR` path.
4. Add your domain and turn on HTTPS (all of the hosts above do this for you).

A `Dockerfile` is included if your host prefers containers.

## Make it yours (all in /admin, no code)

- **Settings**: store name, currency label, shipping fee, free-shipping amount, contact details,
  WhatsApp number, bank transfer details, announcement bar
- **Products**: add, edit, hide or delete fragrances; set prices and stock per size; paste a photo link
  (https://...) to replace the drawn bottle with your own product photo
- **Promo codes**: create codes with a percentage, a use limit, pause or delete them
  (`NOOR10` is included as an example, delete it if you do not want it)

The 10 starter products are examples. Replace them with your real catalogue before launch.
Also edit the story text and FAQ answers (delivery times, returns) in `public/index.html` to match your policies.

## Order alerts (optional)

Orders always appear in the admin panel. To also get notified, fill in `.env`:

- **Email**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `OWNER_EMAIL`, `MAIL_FROM`.
  You get an email for each order; customers who entered an email get a confirmation.
- **Webhook**: `ORDER_WEBHOOK_URL`. Each new order is sent as JSON, so you can forward it to
  WhatsApp, Telegram, Google Sheets and similar through Zapier, Make or n8n.

## Payments

Checkout supports cash on delivery and bank transfer (your bank details are shown after the order, and
you mark the order "Payment received" in admin). Card payments are not included. To add them, connect a
Pakistani gateway (for example Safepay, PayFast or Stripe where available) at the `POST /api/orders` step in `server.js`.

## Backups

Copy `data/store.db` (and the `-wal` / `-shm` files next to it if present) regularly, ideally while the
server is stopped, or schedule a copy on your host. Export orders any time from Admin > Orders > Export CSV.

## Security notes

- Admin sign-in is rate limited; the session cookie is HttpOnly, SameSite=Strict and Secure in production
- All customer text is escaped in the pages; CSV export is protected against spreadsheet formula injection
- Orders are rate limited per connection and include a hidden spam trap field
- Keep `.env` private and never commit it
