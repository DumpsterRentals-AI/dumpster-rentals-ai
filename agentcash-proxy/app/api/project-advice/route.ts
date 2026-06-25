import { router } from '@/lib/router';
import { advisorRequestSchema, advisorResponseSchema } from '@/lib/schemas';
import { callUpstreamAdvisor } from '@/lib/upstream';

export const POST = router
  .route({ path: 'project-advice', method: 'POST' })
  .paid('0.010000')
  .body(advisorRequestSchema)
  .output(advisorResponseSchema)
  .inputExample({
    zipCode: '78701',
    wasteTypes: ['construction debris', 'wood'],
    projectType: 'remodel',
    timeline: 'this-week',
    projectNotes: 'Kitchen renovation with old cabinets and drywall.',
    quoteOptions: [
      { size_yards: 10, min_price: 399 },
      { size_yards: 20, min_price: 549 },
    ],
  })
  .outputExample({
    source: 'rules',
    summary:
      'For a remodel project in 78701, start with a 20-yard dumpster — best fit and confirm delivery access before scheduling.',
    recommendedSizes: [
      {
        sizeYards: 20,
        label: '20-yard dumpster — best fit',
        rationale: 'Best starting point for the selected project type and debris mix.',
        estimatedPrice: 549,
      },
    ],
    projectPlan: [
      'Confirm the debris mix and separate restricted materials.',
      'Choose a flat placement area with truck access and overhead clearance.',
      'Reserve the delivery window after selecting the final container size.',
    ],
    disposalAlerts: ['Avoid hazardous materials such as paint, chemicals, batteries, tires, and asbestos.'],
    nextSteps: [
      'Review available live pricing for the zip code.',
      'Confirm municipal permit rules if the dumpster sits on a street or sidewalk.',
      'Share the recommendation with support to complete scheduling.',
    ],
    confidence: 'medium',
  })
  .description('Get AI project advice for dumpster size, disposal constraints, and timeline planning.')
  .handler(async ({ body }) => callUpstreamAdvisor(body));
