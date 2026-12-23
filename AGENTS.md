# AGENTS.md

## Cursor Cloud specific instructions

This is a single-page-style React SPA (Vite + TypeScript + shadcn/ui + Tailwind) for a
dumpster-rental marketing site. There is **one** service: the Vite dev server. There is
no local backend — the app talks to a **hosted Supabase** project whose URL and anon key
are hardcoded in `src/integrations/supabase/client.ts` (`.env` is git-ignored; none is committed).

- Package manager: use **npm** (`package-lock.json` is the source of truth). A `bun.lockb`
  also exists but bun is not used in this environment.
- Standard commands (see `package.json` scripts):
  - Dev server: `npm run dev` — serves on `http://localhost:8080` (port/host set in `vite.config.ts`).
  - Build: `npm run build`
  - Lint: `npm run lint` — note: a few **pre-existing** lint errors/warnings exist in the
    generated `src/components/ui/*` files and `tailwind.config.ts`; these are not from setup.
  - Test: `npm run test` (Vitest, jsdom). Test setup is `src/test/setup.ts`; tests live in `src/**/*.{test,spec}.{ts,tsx}`.
- The quote form (`src/components/QuoteForm.tsx`) and contact form submit to the hosted
  Supabase backend. End-to-end testing works without any local DB. If a zip code is not in
  the `service_zip_codes` table, the form correctly shows a "we don't service your area yet"
  message — that is a successful response, not an error.

## Where business data lives

This repository is **public**. A hauler's prices, fees, map zones and coverage are that
hauler's commercial terms: they live only as rows in Supabase. Commit schema, never the
rows — no seed files, fixtures, test data or docs that carry them.

| Question | Table | Who can read it |
| --- | --- | --- |
| Where does the site take orders? | `service_zip_codes` | public |
| What does the site charge? | `dra_pricing`, shown to customers through `pricing_public` | `pricing_public` public; `dra_pricing` private |
| Which haulers exist (suppliers and competitors)? | `haulers` | private |
| What do competitors charge on their own sites? | `competitor_price_snapshots` | private |
| What is a hauler's own price list, by kind of customer? | `hauler_rate_cards` | private |
| Which fees does a hauler add on top (delivery, per item, dry run...)? | `hauler_fees` | private |
| Which ZIPs does a hauler say it covers? | `hauler_service_zips` | private |
| Which map zones does a hauler price by, and on what terms? | `hauler_zones` (PostGIS polygons) | private |

Price tiers (`hauler_rate_cards.tier`, `hauler_fees.tier`):

- `contractor` — what the hauler charges commercial customers who rent often.
- `retail` — what the hauler charges a one-off homeowner.
- `broker` — what the hauler charges this platform. This is the only tier that is a cost,
  and the only one that may feed `dra_pricing.our_cost`. Before reading a margin as real,
  check that `our_cost` was filled from `broker` rows.

Rules for the private tables:

- Private means service role only: row level security is on with no policy, and the
  default grants to `anon` and `authenticated` are revoked. Don't add a policy or a grant.
  Read them from an edge function with the service role, never from the browser.
- A row with `is_confirmed = false` has not been checked with the hauler. Don't build a
  price or a customer-facing statement on it.
- Nothing from a hauler's terms is shown to customers.
- `hauler_service_zips` is what a hauler says it covers; `service_zip_codes` is where the
  site sells. They are different lists on purpose.
- `hauler_fee_schedules` is an older table with one column per fee. It is empty and nothing
  reads it. Put fees in `hauler_fees`, which also records the tier and the unit.
- `src/integrations/supabase/types.ts` can be behind the database (the `hauler_*` tables
  are not in it yet). Regenerate it before relying on it for a table.
