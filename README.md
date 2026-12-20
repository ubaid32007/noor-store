# Noor Parfumerie: online perfume store

A complete store: customers browse and order, you manage products, stock and orders from an admin panel.

- **Storefront** at `/`: catalogue, filters, scent finder, product pages, bag, checkout, order tracking
- **Admin panel** at `/admin`: orders (status, paid, notes, CSV export), products (prices, stock, photos), promo codes, settings
- Prices, stock and discounts are checked on the server, so customers cannot change them in the browser
- Stock goes down when an order is placed and comes back if you cancel the order
- Data lives in Postgres. On your own computer it runs with no setup (data is kept in `./data`).

## Run it on your computer

Needs Node.js 22 or newer.

```
npm install
cp .env.example .env      # then open .env and set ADMIN_PASSWORD
npm start
```

Open http://localhost:3000 for the store and http://localhost:3000/admin for the admin panel.
If you skip ADMIN_PASSWORD while testing, a random password is printed in the terminal.

## Put it online on Vercel (free)

1. Import this repository in Vercel. No build settings are needed, `vercel.json` has them.
2. In the project, open **Storage**, create a **Neon Postgres** database and connect it to the project.
   This adds `DATABASE_URL` for you.
3. In **Settings > Environment Variables** add `ADMIN_PASSWORD` (10+ characters) and `SESSION_SECRET`
   (32+ random characters). Redeploy.
4. Open `/admin`, sign in, and replace the example products with yours.

Tables and the starter products are created automatically the first time the site loads.

Any other host that runs Node works too (Railway, Render, a VPS, the included `Dockerfile`): set `DATABASE_URL`
to a Postgres database, or mount a disk at `DATA_DIR` and leave it empty.

## Make it yours (all in /admin, no code)

- **Settings**: store name, currency label, shipping fee, free-shipping amount, contact details,
  WhatsApp number, bank transfer details, announcement bar
- **Products**: add, edit, hide or delete fragrances; set prices and stock per size; paste a photo link
  (https://...) to replace the drawn bottle with your own product photo
- **Promo codes**: create codes with a percentage and a use limit, pause or delete them
  (`NOOR10` is included as an example, delete it if you do not want it)

The 10 starter products are examples. Replace them with your real catalogue before launch.
Also edit the story text and FAQ answers (delivery times, returns) in `public/index.html` to match your policies.

## Order alerts (optional)

Orders always appear in the admin panel. To also get notified, add these environment variables:

- **Email**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `OWNER_EMAIL`, `MAIL_FROM`.
  You get an email for each order; customers who entered an email get a confirmation.
- **Webhook**: `ORDER_WEBHOOK_URL`. Each new order is sent as JSON, so you can forward it to
  WhatsApp, Telegram, Google Sheets and similar through Zapier, Make or n8n.

## Payments

Checkout supports cash on delivery and bank transfer (your bank details are shown after the order, and
you mark the order "Payment received" in admin). Card payments are not included. To add them, connect a
Pakistani gateway (for example Safepay or PayFast) at the `POST /api/orders` step in `app.js`.

## Backups

Neon keeps point-in-time history on its free plan. You can also export all orders any time from
Admin > Orders > Export CSV.

## Security notes

- Admin sign-in is rate limited; the session cookie is HttpOnly, SameSite=Strict and Secure in production
- All customer text is escaped in the pages; CSV export is protected against spreadsheet formula injection
- Orders are rate limited per connection and include a hidden spam trap field. On Vercel these limits
  are per server instance, so they slow abuse down rather than stop it completely.
- Keep `.env` private and never commit it
