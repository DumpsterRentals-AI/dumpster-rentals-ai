# DumpsterRentals.AI

DumpsterRentals.AI is a Vite, React, TypeScript, shadcn/ui, Tailwind CSS, and Supabase lead-generation app for local dumpster rental quotes.

The app now includes an AI Project Advisor that turns quote inputs into size guidance, disposal alerts, and scheduling next steps. The browser calls a Supabase Edge Function so model credentials stay server-side.

## Local development

npm i
npm run dev

## AI advisor

The AI advisor is implemented at `supabase/functions/ai-project-advisor/index.ts`.

Deploy it with the Supabase CLI and set an OpenAI key as a Supabase secret:

```sh
supabase functions deploy ai-project-advisor
supabase secrets set OPENAI_API_KEY=...
```

If `OPENAI_API_KEY` is not configured, the function returns deterministic rules-based guidance so the user experience remains usable.

## Scripts

- `npm run dev` - start Vite
- `npm run build` - production build
- `npm run lint` - lint
- `npm test` - run Vitest

## Deployment

The current live site is available at https://dumpsterrentalsai.vercel.app/.

Publish the frontend through Lovable, Vercel, or any Vite-compatible static host. Deploy the Supabase Edge Function separately before relying on live model output.
