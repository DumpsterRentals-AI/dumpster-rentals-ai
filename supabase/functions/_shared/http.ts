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

const WINDOW_MS = 60_000;

/**
 * Two in-memory limits for a function that spends a paid API key.
 *
 *  - Per caller, so one browser cannot hog the function. The caller address
 *    comes from a request header a client can set, so this is fairness only.
 *  - Across all callers, so sending a different address each time does not
 *    buy more calls. This is the limit that protects the key.
 *
 * Counts live in one function instance and start again when it restarts, and
 * the platform may run several instances, so neither limit is a hard cap on
 * spend. The hard cap is a spend limit on the Anthropic key. A refused call
 * costs the customer nothing: the page falls back to its built-in estimate.
 */
export function rateLimiter(maxPerCallerPerMinute: number, maxTotalPerMinute: number) {
  const callers = new Map<string, number[]>();
  let total: number[] = [];
  return (req: Request): boolean => {
    const now = Date.now();
    total = total.filter((t) => now - t < WINDOW_MS);
    if (total.length >= maxTotalPerMinute) return false;

    const who = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim() || "unknown";
    const recent = (callers.get(who) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= maxPerCallerPerMinute) {
      callers.set(who, recent);
      return false;
    }

    recent.push(now);
    callers.set(who, recent);
    total.push(now);

    // Forget callers that have gone quiet. Active callers keep their counts.
    if (callers.size > 1000) {
      for (const [key, times] of callers) {
        if (now - times[times.length - 1] >= WINDOW_MS) callers.delete(key);
      }
    }
    return true;
  };
}

/** Read a JSON body no larger than `maxBytes`. Returns null when it is missing, too big or not JSON. */
export async function readJson(req: Request, maxBytes: number): Promise<Record<string, unknown> | null> {
  try {
    // Turn away an oversized upload before reading it, when the client says how big it is.
    const declared = Number(req.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > maxBytes) return null;
    const text = await req.text();
    if (text.length > maxBytes) return null;
    const body = JSON.parse(text);
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
