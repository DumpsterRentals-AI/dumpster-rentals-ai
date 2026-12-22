# DumpsterRentals.AI

DumpsterRentals.AI is a Vite, React, TypeScript, shadcn/ui, Tailwind CSS, and Supabase app for local dumpster rental quotes and bookings.

Customers pick a size with the size helper (`/size-helper`), mark where the dumpster goes, and book (`/book`). Prices come from the Supabase `pricing_public` table and are never written into the code.

## Local development

```sh
npm i
npm run dev
```

The dev server runs on http://localhost:8080.

## Scripts

- `npm run dev` - start Vite
- `npm run build` - production build
- `npm run lint` - lint
- `npm test` - run Vitest

## Size helper estimates (Claude)

Two Supabase Edge Functions size a project from a description, a photo, or a list of items:

- `supabase/functions/size-estimate/index.ts`
- `supabase/functions/size-items/index.ts`

Deploy them with the Supabase CLI and store an Anthropic API key as a Supabase secret. The key stays on the server and never reaches the browser.

```sh
supabase functions deploy size-estimate
supabase functions deploy size-items
supabase secrets set ANTHROPIC_API_KEY=...
```

Without the key the functions answer "not set up" and the size helper uses its built-in estimate, so the page keeps working. `ESTIMATE_MODEL` and `ITEMS_MODEL` are optional secrets that change the model each function uses.

## Satellite placement tool (Google Maps)

With a Google Maps browser key, the placement step shows an aerial photo of the delivery address and lets the customer drag a to-scale dumpster onto the spot. The driver gets a link to the marked spot (`/placement`).

1. In Google Cloud, enable "Maps JavaScript API" and "Geocoding API".
2. Create a key for the website. Under "Application restrictions" choose "Websites" and add every address the site is served from. Under "API restrictions" allow only those two APIs.
3. Set the key as `VITE_GOOGLE_MAPS_API_KEY` where the site is built (see `.env.example`), then build again. Vite reads it at build time.

A browser key is visible to every visitor, so the website restriction is what protects it. Without the key the site shows the measured driveway checker and never calls Google.

## Home page and delivery address lookup

The home page opens with a headline and one large button, "Check Your Price", which leads to the quote form at `/quote`. The home page itself has no quote form.

- **Where we deliver.** The service-area section lists the states, counties and towns in `service_zip_codes`, with their counts. Add or remove rows in that table and the page follows; no place name or count is written in the code.

The quote form asks for a waste type and a delivery address, and suggests addresses as the customer types. The suggestions come from OpenStreetMap (the Photon service, `src/lib/address-suggest.ts`), which needs no account or key. The box also takes a ZIP code on its own. Only the ZIP and the waste type are saved with a quote request. A Google address box (`src/components/AddressField.tsx`) is in the code but is not used by the form at the moment.

### Customer reviews

The site shows no reviews until real ones are added in `src/config/business.ts`:

- `reviews`: each one needs the customer's words, their name, where it was posted (`source`, for example "Google") and when (`date`). `rating` and a link to the review (`url`) are optional. The first three show on the home page and all of them on `/reviews`.
- `reviewSummary`: an overall rating and count, with where it comes from, a link, and the date it was read. Leave it `null` unless the figure can be checked at that link.
- `leaveReviewUrl`: the page where customers leave a review. Until it is set, `/reviews` asks for feedback by email.

With `reviews` empty the home page has no review section, and `/reviews` says none are published yet.

### Menu and information pages

The top menu's entries are the `navEntries` list in `src/components/Navbar.tsx`. "Temporary Rentals" opens a list of three pages:

- **How it Works** (`/how-it-works`): the rental in five steps. It restates what the quote form, booking page and FAQs already say, so change it when those change.
- **Roll Off Dumpster Sizes** (`/dumpster-sizes`).
- **Roll Off Dumpster Prices** (`/dumpster-prices`): the lowest current price of each size, read live from `pricing_public`. A size with no price in Supabase shows "Ask for a quote". No dollar figure is written in the page.

The full menu shows from 1024px wide; narrower screens get the menu button.

## Card payment at booking (Stripe)

When this is set up, the last booking button becomes "Continue to payment". The order is saved first, then the customer pays on Stripe's own page and comes back to `/order/payment`. The site never handles a card number.

```
/book  ->  order saved  ->  order-checkout  ->  Stripe payment page  ->  /order/payment
                            (works out the amount                         (order-payment asks Stripe
                             from the price list)                          how it ended and records it)
```

The amount is worked out on the server from `dra_pricing` and `service_areas`. The browser only says which order to pay for. If the total saved with the order doesn't match the price list, no payment page is opened.

Knowing an order's id is not enough to open its payment page. The browser that places an order saves a random secret with it (`orders.checkout_token`) and keeps a copy for that tab. `order-checkout` opens a payment page only for a request that sends the same secret back, and answers a wrong secret exactly like an order that doesn't exist. The public key can write the secret once and can never read it. This means an order can be paid online only from the tab it was booked in; an order whose tab was closed, or that was saved before the column existed, has to be paid another way.

### Who can read an order

The key in the site's code is public, so anything it can read, anyone can read. It is not allowed to read the `orders` table at all. The browser picks the order's id itself, saves the order without reading it back, and then asks the database function `order_brief(id, secret)` for the order number and total. That function answers only when the secret matches, and returns only those two values. Without the secret an order id tells a stranger nothing.

Three migrations set this up, and the order matters:

| Step | Migration | When |
| --- | --- | --- |
| 1 | `20261219110000_order_checkout_token.sql` adds the secret column | Any time. It only adds. |
| 2 | `20261219120000_order_brief_lookup.sql` adds the lookup | Any time after step 1. It only adds. |
| 3 | `20261219130000_orders_private_read.sql` takes away the public key's read access | **Only after the site with this code is live.** |

A site built before this change reads the order back from the table when it saves it. If step 3 is applied while that older site is still live, its bookings fail. The newer site works at every step, so the safe order is: steps 1 and 2, deploy the site, then step 3.

Three Supabase Edge Functions do the work:

- `supabase/functions/order-checkout` opens the payment page.
- `supabase/functions/order-payment` tells the returning customer how the payment ended and records it in the `payments` table.
- `supabase/functions/order-payment-webhook` records the payment when the customer pays but closes the tab before coming back. Stripe calls it, so it checks Stripe's signature instead of a Supabase login (`verify_jwt = false` in `supabase/config.toml`).

To switch it on:

1. Apply `supabase/migrations/20261219100000_fix_payments_allowed_values.sql`. Until then the `payments` table refuses the status `captured`. Then apply `supabase/migrations/20261219110000_order_checkout_token.sql`, which adds the column for the order's secret. Do this before deploying the functions: they read that column. The other two migrations are described under "Who can read an order" above.
2. Deploy the functions:

   ```sh
   supabase functions deploy order-checkout
   supabase functions deploy order-payment
   supabase functions deploy order-payment-webhook --no-verify-jwt
   ```

3. Make sure a Stripe secret key is stored as a Supabase secret. The functions read `STRIPE_CHECKOUT_KEY` first and fall back to `STRIPE_SECRET_KEY`. A live key switches payments on. A test key (`sk_test_...`) declines real cards, so it is ignored unless the secret `CHECKOUT_ALLOW_TEST_KEY` is set to `true`. With that set you can run the whole flow with Stripe's test card 4242 4242 4242 4242; remove it before real customers use the site.
4. In Stripe, add a webhook endpoint for `https://<project-ref>.supabase.co/functions/v1/order-payment-webhook` with the events `checkout.session.completed` and `checkout.session.expired`. Store its signing secret as the Supabase secret `STRIPE_ORDER_WEBHOOK_SECRET`.
5. The site addresses allowed to start a payment are listed in `supabase/functions/_shared/site-origins.ts`. Add a new domain there, or put it in the `CHECKOUT_ALLOWED_ORIGINS` secret (comma separated).

### Saved cards and extra charges (extra tons, extra days)

When the price list has an extra-ton rate (`dra_pricing.tonnage_overage_rate`) or an extra-day rate (`dra_pricing.rental_period_overage`) for the order, checkout saves the customer's card with Stripe. The booking page and Stripe's payment page both say so, with the rates, before the customer pays. The card reference, the rates and the exact words agreed to are kept in `order_cards`. No card number is stored on this side.

`supabase/functions/order-overage` charges that card later. It is for the business only:

- It needs the owner's secret in the `x-overage-secret` header. The function stays off until the Supabase secret `OVERAGE_ADMIN_SECRET` (32 characters or more) is set. Nothing on the public site calls it.
- The amount is never sent in. It is worked out from the rates saved with the card: extra tons times the ton rate, plus extra days times the day rate. No tax is added.
- One charge is capped at $1,500 unless the secret `OVERAGE_MAX_CHARGE` (dollars) says otherwise.
- Every charge is recorded in `overage_charges`. Stripe emails the customer a receipt.

To switch it on, apply `supabase/migrations/20261222090000_saved_cards_and_overage_charges.sql` **before** redeploying the three payment functions, then:

```sh
supabase functions deploy order-checkout
supabase functions deploy order-payment
supabase functions deploy order-payment-webhook --no-verify-jwt
supabase functions deploy order-overage
supabase secrets set OVERAGE_ADMIN_SECRET="$(openssl rand -hex 32)"
```

To charge an order, first look at what would be charged (`dryRun`), then send it for real with a new `requestId`:

```sh
curl -X POST "https://<project-ref>.supabase.co/functions/v1/order-overage" \
  -H "Authorization: Bearer <site public key>" \
  -H "x-overage-secret: <OVERAGE_ADMIN_SECRET>" \
  -H "Content-Type: application/json" \
  -d '{"orderNumber":"BLZ-0042","extraTons":1.5,"extraDays":2,"dryRun":true}'

curl ... -d '{"requestId":"<new UUID, e.g. from uuidgen>","orderNumber":"BLZ-0042","extraTons":1.5,"extraDays":2,"note":"scale ticket 1183"}'
```

What the answers mean:

| Answer | Meaning | What to do |
| --- | --- | --- |
| 200 `charged` | The card was charged. | Nothing. |
| 402 `declined` | The bank refused, or wants the customer to approve it. Nothing was taken. | Ask the customer for another way to pay, or try later with a new `requestId`. |
| 409 `duplicate` | This order already has a charge for exactly these extras. | If a second one is really meant, add `"repeat": true`. |
| 409 `no-card` | The order has no saved card (paid before this change, or not online). | Send an invoice. |
| 502 `unknown` | The result could not be confirmed. | Send exactly the same request again, with the same `requestId`. It will not charge twice. |
| 409 `check-stripe` | A charge was left unfinished for over 23 hours. | Look it up in Stripe before doing anything else. |

Without a Stripe key, or before the functions are deployed, booking works as before: the button says "Place Order" and no payment is taken.

An order is paid when it has a row in `payments` with status `captured`. An order with no such row was saved but not paid, so check before dispatching. Refunds are made in the Stripe dashboard. Saving a card for later charges (extra weight, extra days) is not included.

`vercel.json` sends every address to the app, which the return from Stripe (`/order/payment`) and the driver link (`/placement`) both need.

## Deployment

The current live site is available at https://dumpsterrentalsai.vercel.app/.

Publish the frontend through Vercel or any Vite-compatible static host. Deploy the Supabase Edge Functions separately before relying on live model output.
