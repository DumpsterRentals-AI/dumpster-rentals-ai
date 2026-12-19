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

## Deployment

The current live site is available at https://dumpsterrentalsai.vercel.app/.

Publish the frontend through Vercel or any Vite-compatible static host. Deploy the Supabase Edge Functions separately before relying on live model output.
