import { HttpError } from '@agentcash/router';

import { advisorResponseSchema, type AdvisorRequest, type AdvisorResponse } from '@/lib/schemas';

const DEFAULT_UPSTREAM_ADVISOR_URL = 'http://127.0.0.1:54321/functions/v1/ai-project-advisor';

const getUpstreamAdvisorUrl = () => process.env.UPSTREAM_ADVISOR_URL || DEFAULT_UPSTREAM_ADVISOR_URL;

export const callUpstreamAdvisor = async (payload: AdvisorRequest): Promise<AdvisorResponse> => {
  const upstreamUrl = getUpstreamAdvisorUrl();

  const headers: HeadersInit = {
    'content-type': 'application/json',
  };

  if (process.env.UPSTREAM_ADVISOR_API_KEY) {
    headers.Authorization = `Bearer ${process.env.UPSTREAM_ADVISOR_API_KEY}`;
  }

  const response = await fetch(upstreamUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  if (!response.ok) {
    const message = await response.text();
    throw new HttpError(`Upstream advisor call failed (${response.status}): ${message || 'unknown error'}`, 502);
  }

  const responseJson = await response.json();
  return advisorResponseSchema.parse(responseJson);
};
