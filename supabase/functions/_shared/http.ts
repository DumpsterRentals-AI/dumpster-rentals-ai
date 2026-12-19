/** Shared helpers for the size helper's edge functions. */

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

/**
 * Best-effort limit per caller. Each function instance keeps its own counts,
 * so this slows a single noisy browser rather than acting as a hard cap. Set a
 * spend limit on the Anthropic account as the real backstop.
 */
export function rateLimiter(maxPerMinute: number) {
  const hits = new Map<string, number[]>();
  return (req: Request): boolean => {
    const who = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
    const now = Date.now();
    const recent = (hits.get(who) ?? []).filter((t) => now - t < 60_000);
    if (recent.length >= maxPerMinute) {
      hits.set(who, recent);
      return false;
    }
    recent.push(now);
    hits.set(who, recent);
    if (hits.size > 5000) hits.clear();
    return true;
  };
}

/** Read a JSON body no larger than `maxBytes`. Returns null when it is missing, too big or not JSON. */
export async function readJson(req: Request, maxBytes: number): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > maxBytes) return null;
    const body = JSON.parse(text);
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
