/**
 * order-payment: tell a customer who has come back from the Stripe payment
 * page whether their payment went through, and save the result.
 *
 * The answer comes from Stripe, not from anything the browser says. The caller
 * must know the payment page's reference, which only the payer's browser gets.
 */
import { corsHeaders, json, rateLimiter, readJson } from "../_shared/http.ts";
import { confirmPayment } from "../_shared/payments.ts";
import { paymentsStore } from "../_shared/payments-store.ts";
import { stripeGateway, stripeKey } from "../_shared/stripe-gateway.ts";

// 20 a minute for one caller, 120 a minute for everyone together.
const allow = rateLimiter(20, 120);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const key = stripeKey();
  if (!key) return json({ code: "not-set-up", error: "Card payments are not set up." }, 503);
  if (!allow(req)) return json({ code: "busy", error: "Too many requests. Try again in a minute." }, 429);

  try {
    const result = await confirmPayment(await readJson(req, 2000), {
      gateway: stripeGateway(key),
      store: paymentsStore(),
      log: (message, error) => console.error(message, error instanceof Error ? error.message : error),
    });
    return json(result.body, result.status);
  } catch (error) {
    console.error("order-payment failed:", error instanceof Error ? error.message : error);
    return json({ code: "failed", error: "We couldn't check that payment. Please try again or call us." }, 502);
  }
});
