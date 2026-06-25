import { z } from 'zod';

export const quoteOptionSchema = z.object({
  size_yards: z.number().int().positive(),
  min_price: z.number().positive(),
});

export const advisorRequestSchema = z.object({
  zipCode: z.string().regex(/^\d{5}$/, 'zipCode must be a 5-digit US ZIP code'),
  wasteTypes: z.array(z.string().min(1)).min(1),
  projectType: z.string().min(1),
  timeline: z.string().min(1),
  projectNotes: z.string().min(1).optional(),
  quoteOptions: z.array(quoteOptionSchema).optional(),
});

export const advisorResponseSchema = z.object({
  source: z.enum(['openai', 'rules']),
  summary: z.string(),
  recommendedSizes: z.array(
    z.object({
      sizeYards: z.number().int().positive(),
      label: z.string(),
      rationale: z.string(),
      estimatedPrice: z.number().positive().optional(),
    }),
  ),
  projectPlan: z.array(z.string()),
  disposalAlerts: z.array(z.string()),
  nextSteps: z.array(z.string()),
  confidence: z.enum(['high', 'medium', 'low']),
});

export type AdvisorRequest = z.infer<typeof advisorRequestSchema>;
export type AdvisorResponse = z.infer<typeof advisorResponseSchema>;
