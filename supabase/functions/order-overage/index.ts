/**
 * order-overage: charge an order's saved card for extra weight or extra days.
 *
 * FOR THE BUSINESS ONLY. Nothing on the public site calls this. Every request
 * must carry the owner's secret in the `x-overage-secret` header, and the
 * function stays off until that secret (OVERAGE_ADMIN_SECRET, at least 32
 * characters) is set. The site's public key is not enough to use it.
 *
 * Body: { requestId, orderNumber (or orderId), extraTons, extraDays, note?, repeat?, dryRun? }
 *   dryRun: true   shows the amount and the card without charging.
 *   requestId      a new UUID for each new charge. The same one never charges twice.
 *
 * The amount is worked out here from the rates the customer agreed to at
 * checkout. OVERAGE_MAX_CHARGE (dollars, default 1500) caps a single charge.
 */
import { json, rateLimiter, readJson } from "../_shared/http.ts";
import { chargeOverage, DEFAULT_MAX_OVERAGE_CENTS, sameSecret } from "../_shared/payments.ts";
import { paymentsStore } from "../_shared/payments-store.ts";
import { stripeGateway, stripeKey } from "../_shared/stripe-gateway.ts";

// Wrong guesses at the secret are slowed to a crawl: 10 requests a minute in all.
const allow = rateLimiter(10, 10);
const MIN_SECRET_LENGTH = 32;

Deno.serve(async (req) => {
  // No CORS answer on purpose: a web page in a browser has no business calling this.
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const secret = (Deno.env.get("OVERAGE_ADMIN_SECRET") ?? "").trim();
  const key = stripeKey();
  if (secret.length < MIN_SECRET_LENGTH || !key) {
    return json({ code: "not-set-up", error: "Extra charges are not set up." }, 503);
  }
  if (!allow(req)) return json({ code: "busy", error: "Too many requests. Try again in a minute." }, 429);

  const sent = req.headers.get("x-overage-secret") ?? "";
  if (!sameSecret(sent, secret)) return json({ code: "forbidden", error: "Not allowed." }, 403);

  const limit = Number(Deno.env.get("OVERAGE_MAX_CHARGE"));
  try {
    const result = await chargeOverage(await readJson(req, 2000), {
      gateway: stripeGateway(key),
      store: paymentsStore(),
      maxChargeCents: Number.isFinite(limit) && limit > 0 ? Math.round(limit * 100) : DEFAULT_MAX_OVERAGE_CENTS,
    });
    return json(result.body, result.status);
  } catch (error) {
    console.error("order-overage failed:", error instanceof Error ? error.message : error);
    return json(
      {
        code: "unknown",
        charged: null,
        error:
          "We could not confirm whether the card was charged. Send exactly the same request again (same requestId): it will finish the charge or report it, and will not charge twice.",
      },
      502,
    );
  }
});
