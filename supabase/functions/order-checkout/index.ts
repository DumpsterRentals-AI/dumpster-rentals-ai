/**
 * order-checkout: open a Stripe card payment page for an order the booking
 * page has just saved, and return its address.
 *
 * The amount is worked out here from the live price list. The total the
 * browser saved with the order is only compared against it.
 *
 * Needs the STRIPE_SECRET_KEY secret (or STRIPE_CHECKOUT_KEY for a key of its
 * own). Without one the function answers "not set up" and the booking page
 * keeps its pay-later confirmation.
 */
import { corsHeaders, json, rateLimiter, readJson } from "../_shared/http.ts";
import { startCheckout } from "../_shared/payments.ts";
import { paymentsStore } from "../_shared/payments-store.ts";
import { stripeGateway, stripeKey } from "../_shared/stripe-gateway.ts";

// 6 a minute for one caller, 60 a minute for everyone together.
const allow = rateLimiter(6, 60);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const key = stripeKey();
  const body = await readJson(req, 2000);

  // The booking page asks this first, to know whether to offer card payment.
  if (body?.check === true) return json({ enabled: Boolean(key) });

  if (!key) return json({ code: "not-set-up", error: "Card payments are not set up." }, 503);
  if (!allow(req)) return json({ code: "busy", error: "Too many requests. Try again in a minute." }, 429);

  try {
    const result = await startCheckout(body, {
      gateway: stripeGateway(key),
      store: paymentsStore(),
      extraOrigins: Deno.env.get("CHECKOUT_ALLOWED_ORIGINS") ?? "",
      log: (message, error) => console.error(message, error instanceof Error ? error.message : error),
    });
    return json(result.body, result.status);
  } catch (error) {
    console.error("order-checkout failed:", error instanceof Error ? error.message : error);
    return json({ code: "failed", error: "We couldn't open the payment page. Please try again or call us." }, 502);
  }
});
