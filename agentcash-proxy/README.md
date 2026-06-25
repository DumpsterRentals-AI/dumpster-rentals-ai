# AgentCash proxy

This service wraps the existing dumpster advisor backend with AgentCash payments and discovery metadata.

## What it provides

- `POST /api/project-advice` as a paid route (`x402` + `MPP` when MPP env vars are set)
- `GET /openapi.json` discovery contract
- `GET /.well-known/x402` protocol discovery
- `GET /llms.txt` agent usage guidance

## Quickstart

1. Install dependencies (already checked into this repo lockfile):
   - `npm install`
2. Generate local env values:
   - `npm run setup:env`
3. Edit `.env.local` and set:
   - `CDP_API_KEY_ID`
   - `CDP_API_KEY_SECRET`
   - `UPSTREAM_ADVISOR_URL` (if your upstream is not local Supabase)
4. Run locally:
   - `npm run dev`

## Validate discovery

- `npx -y @agentcash/discovery@latest discover "http://127.0.0.1:3001"`
- `npx -y @agentcash/discovery@latest check "http://127.0.0.1:3001/api/project-advice"`

## Registration links

- x402scan: https://www.x402scan.com/resources/register
- mppscan: https://www.mppscan.com/register
