# AGENTS.md

## Cursor Cloud specific instructions

This is a single-page-style React SPA (Vite + TypeScript + shadcn/ui + Tailwind) for a
dumpster-rental marketing site. There is **one** service: the Vite dev server. There is
no local backend — the app talks to a **hosted Supabase** project whose URL and anon key
are committed in `.env` and hardcoded in `src/integrations/supabase/client.ts`.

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
