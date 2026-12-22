/** The Stripe side of the order payment functions. */
import Stripe from "npm:stripe@23.4.0";
import type { Gateway } from "./payments.ts";
import { chargeParams, sessionParams, toChargeResult, toCheckoutSession, usableKey } from "./stripe-map.ts";

/**
 * The Stripe secret key, read from the function secrets. STRIPE_CHECKOUT_KEY
 * lets checkout use its own restricted key; otherwise the key the Stripe sync
 * already uses is shared. A test key is ignored unless CHECKOUT_ALLOW_TEST_KEY
 * is "true", so payments stay off until a live key is in place or test mode
 * is asked for.
 */
export const stripeKey = (): string =>
  usableKey(
    Deno.env.get("STRIPE_CHECKOUT_KEY") ?? Deno.env.get("STRIPE_SECRET_KEY"),
    Deno.env.get("CHECKOUT_ALLOW_TEST_KEY") === "true",
  );

export const stripeClient = (key: string): Stripe =>
  new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });

export function stripeGateway(key: string): Gateway {
  const stripe = stripeClient(key);
  return {
    async createSession(input) {
      const session = await stripe.checkout.sessions.create(sessionParams(input), {
        idempotencyKey: input.idempotencyKey,
      });
      return { id: session.id, url: session.url };
    },

    async getSession(id) {
      try {
        // The card brand and last four digits live on the charge, two levels down.
        const session = await stripe.checkout.sessions.retrieve(id, {
          expand: ["payment_intent.latest_charge"],
        });
        return toCheckoutSession(session);
      } catch (error) {
        if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "resource_missing") {
          return null;
        }
        throw error;
      }
    },

    async chargeSavedCard(input) {
      try {
        const intent = await stripe.paymentIntents.create(chargeParams(input), {
          idempotencyKey: input.idempotencyKey,
        });
        const result = toChargeResult(intent);
        // A charge left waiting for the customer would sit open on their card. Close it.
        if (result.outcome === "declined") await stripe.paymentIntents.cancel(intent.id).catch(() => undefined);
        return result;
      } catch (error) {
        // A refused card arrives as an error that carries the attempt. Anything else means the result is unknown.
        if (error instanceof Stripe.errors.StripeCardError) {
          const intent = error.payment_intent;
          if (intent) await stripe.paymentIntents.cancel(intent.id).catch(() => undefined);
          return toChargeResult({
            id: intent?.id ?? "",
            status: "requires_payment_method",
            last_payment_error: { code: error.code, decline_code: error.decline_code, message: error.message },
          });
        }
        throw error;
      }
    },
  };
}
