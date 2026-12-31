# SIVREN storefront

Next.js App Router storefront for SIVREN’s first heavyweight tee drop in India. The existing sage runway, Instrument Sans, colour backdrops, garment imagery and gesture animations are carried over from the demo. The original demo is a separate project.

## Run locally

Use Node.js 22 and npm.

```sh
npm ci
npm test
npm run dev
```

Open http://localhost:3000. The storefront is browsable with no secrets. Checkout stays closed until configured. The source archive includes the code and product assets.

## How orders flow

1. A runway look or product page supplies the colour and size to the bag. The bag stays in the current browser session.
2. Checkout collects customer details and offers Gwalior pickup or delivery to configured PIN codes. The server validates sellable colours and prices the items and delivery in INR. Each checkout attempt has a unique reference and a browser-held access key.
3. PostgreSQL creates the pending order and the server creates its Razorpay order. Razorpay hosts the payment fields. The client callback and signed webhook both verify against Razorpay and the stored order amount. A pending order only becomes paid after capture is verified. Webhook replays are safe.
4. The private confirmation shows the same items and fulfilment method. Customers can check the pending payment from the same browser session. Use the order reference for customer support if that session is unavailable.
5. Open **/admin/orders** over HTTPS with username **sivren** and the configured admin password. Review paid orders, download colour-and-size quantities, then mark processing, ready for pickup or shipped, and fulfilled. The printer CSV includes paid and processing orders with zero refund and excludes customer details. Keep a copy of each issued batch to avoid ordering the same tees twice.
6. Handle returns and refunds in Razorpay. Refund events reconcile into the dashboard. Partially refunded orders stay visible for manual review and are held out of the printer CSV and fulfilment updates.

## Configure and deploy later

1. Copy **.env.example** to **.env**. Set the canonical HTTPS origin and the approved rupee price **before building**. Use the same public values at build and runtime. The draft price is ₹1,199. Confirm eligible colours, shipping fee and PIN coverage, seller and support details, pickup address, dispatch estimate, terms, privacy and returns before opening.
2. Provision a managed PostgreSQL database with TLS, backups, and restricted credentials. Set **DATABASE_URL** and run **npm run db:migrate** once. The schema migration is repeatable. For hosts using a build image, run migrations as a release job with the source and PostgreSQL driver.
3. Configure Razorpay capture and subscribe **/api/razorpay/webhook** to **payment.captured**, **order.paid**, and **refund.processed**. Use a separate webhook secret. Verify pickup, delivery, captured and failed payments, webhook retries, refunds and private confirmation with Razorpay test credentials on an HTTPS staging domain. The launch check requires a live key for production. Use the gateway’s [checkout integration guide](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps) and [order events](https://razorpay.com/docs/webhooks/orders).
4. Build with **npm run build**, then run **npm start**. The post-build task copies static assets into Next.js standalone output. A Dockerfile is included. Supply runtime secrets through the host and pass **NEXT_PUBLIC_SITE_URL** and **NEXT_PUBLIC_TEE_PRICE_INR** during a Docker build.
5. Apply host-side rate limits to order creation and admin routes, and protect admin access with your deployment’s access controls wherever available. Keep personal data out of logs, define an order-data retention policy, and restrict database access. Download printer CSVs without customer data. Courier booking, tracking emails and store notifications are manual in this version.
6. Approve physical samples, publish confirmed measurements, and replace the generated lookbook images with your sample photography before launch. The existing washed-black route displays **Washed Charcoal**. Confirm whether that SKU is the plain runway tee or the new bone-white chest print and publish matching imagery and copy. This is a made-to-order preorder workflow. Close the window when you hit your printer’s capacity, and have staff track batches before exporting a second time.
7. Enable **PREORDERS_OPEN=on** only after staging passes, set live credentials, and run **npm run check:launch**. That command checks configuration, not processor acceptance. Run one supervised live order and reconcile it before advertising.

## Search and maintenance

The home, First Drop and product pages render on the server. Each product has a unique title, description, canonical URL, share image metadata, and Product JSON-LD. The Offer reflects the approved price and is added only for sellable preorder colours. **SEARCH_INDEXING=on** enables crawl and sitemap only with a valid live launch configuration. Checkout and operations are excluded. Submit **/sitemap.xml** and validate the product markup on the deployed domain. [Google product structured data](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)

- **app/runway-lookbook.jsx**, **app/runway.css** and **public/** hold the runway behaviour, styles and isolated garment/model images. Preserve transparent WebP alpha when replacing them.
- **app/catalog.js** holds colour presentation. Buyable colours are set via **SELLABLE_COLOURS**. Update the validation list in **lib/config.mjs** if you add slugs.
- **lib/orders.mjs** validates and prices orders, handles Razorpay and applies verified payment state. **db/schema.sql** and **app/api/admin/** handle persistence and operations.
- **npm test** checks server pricing, PIN coverage, payment verification and valid state transitions.
