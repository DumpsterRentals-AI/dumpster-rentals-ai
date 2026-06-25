import { createRouterFromEnv } from '@agentcash/router';

const ownershipProofs = process.env.AGENTCASH_OWNERSHIP_PROOFS
  ? process.env.AGENTCASH_OWNERSHIP_PROOFS.split(',').map((proof) => proof.trim()).filter(Boolean)
  : undefined;

export const router = createRouterFromEnv({
  title: 'DumpsterRentals.AI Advisor API',
  version: '1.0.0',
  description: 'Pay-per-call dumpster project advisor API proxy.',
  guidance:
    'Use POST /api/project-advice with zipCode, wasteTypes, projectType, timeline, and optional projectNotes or quoteOptions. The response contains recommended dumpster sizes, disposal alerts, and scheduling next steps.',
  contact: {
    name: 'DumpsterRentals.AI',
    url: 'https://dumpsterrentalsai.vercel.app',
  },
  ownershipProofs,
  strictRoutes: true,
});
