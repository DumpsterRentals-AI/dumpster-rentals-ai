/**
 * order-payment-webhook: Stripe calls this when a payment page is paid or
 * times out. It records the payment even if the customer closed the tab
 * before coming back to the site.
 *
 * Deploy with JWT verification off: Stripe does not send a Supabase key. The
 * request is trusted only when its signature matches STRIPE_ORDER_WEBHOOK_SECRET,
 * the signing secret Stripe shows for this endpoint.
 */
import Stripe from "npm:stripe@23.4.0";
import { json } from "../_shared/http.ts";
import { applyStripeEvent } from "../_shared/payments.ts";
import { paymentsStore } from "../_shared/payments-store.ts";
import { stripeClient, stripeGateway, stripeKey } from "../_shared/stripe-gateway.ts";

const MAX_BODY_BYTES = 500_000;
const crypto = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const key = stripeKey();
  const secret = Deno.env.get("STRIPE_ORDER_WEBHOOK_SECRET");
  if (!key || !secret) return json({ error: "Payment notices are not set up." }, 503);

  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "Missing signature." }, 400);

  // The signature covers the exact bytes Stripe sent, so read the body as text.
  const payload = await req.text();
  if (payload.length > MAX_BODY_BYTES) return json({ error: "Too large." }, 413);

  let event: Stripe.Event;
  try {
    event = await stripeClient(key).webhooks.constructEventAsync(payload, signature, secret, undefined, crypto);
  } catch {
    return json({ error: "Signature check failed." }, 400);
  }

  const object = event.data.object as { object?: unknown; id?: unknown };
  const sessionId = object.object === "checkout.session" && typeof object.id === "string" ? object.id : null;

  try {
    const result = await applyStripeEvent(
      { type: event.type, sessionId },
      { gateway: stripeGateway(key), store: paymentsStore() },
    );
    return json(result.body, result.status);
  } catch (error) {
    // A failure here makes Stripe send the notice again later.
    console.error("order-payment-webhook failed:", error instanceof Error ? error.message : error);
    return json({ error: "Could not save the payment." }, 500);
  }
});
