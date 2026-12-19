/**
 * Translate between this site's payment rules and Stripe's shapes.
 * Plain data in, plain data out, so it can be tested without Stripe.
 */
import type { CheckoutSession, NewSession } from "./payments.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The key to charge with, or "" when payments should stay off.
 *
 * A Stripe test key takes test cards only and declines real ones. It counts
 * only when test mode has been asked for, so a public site can never end up
 * sending real customers to a test payment page.
 */
export function usableKey(key: string | undefined, allowTestKey: boolean): string {
  const trimmed = (key ?? "").trim();
  if (/^(sk|rk)_test_/.test(trimmed) && !allowTestKey) return "";
  return trimmed;
}

/** What we ask Stripe for when opening a payment page. */
export function sessionParams(input: NewSession) {
  const order = input.orderNumber ? `Order ${input.orderNumber}` : "Dumpster rental order";
  const rental = `${input.sizeYards}-yard dumpster rental`;
  const tags = { order_id: input.orderId, order_number: input.orderNumber };
  const line = (name: string, cents: number, description?: string) => ({
    quantity: 1,
    price_data: {
      currency: "usd",
      unit_amount: cents,
      product_data: { name, ...(description ? { description } : {}) },
    },
  });
  // Stripe refuses the whole request for a malformed address, so only pass a plausible one.
  const email = input.email && EMAIL.test(input.email) && input.email.length <= 200 ? input.email : null;

  return {
    mode: "payment" as const,
    // Cards only (this includes Apple Pay and Google Pay), so a payment is settled when the page closes.
    allowed_payment_method_types: ["card" as const],
    line_items: [line(rental, input.baseCents, order), ...(input.taxCents > 0 ? [line("Sales tax", input.taxCents)] : [])],
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    client_reference_id: input.orderId,
    metadata: tags,
    payment_intent_data: { description: `${order}: ${rental}`, metadata: tags },
    ...(email ? { customer_email: email } : {}),
  };
}

/** The parts of a Stripe checkout session this site reads. */
export type StripeSessionLike = {
  id: string;
  status: string | null;
  payment_status: string;
  url: string | null;
  amount_total: number | null;
  client_reference_id: string | null;
  metadata: Record<string, string> | null;
  payment_intent:
    | string
    | null
    | {
        id: string;
        latest_charge?:
          | string
          | null
          | { payment_method_details?: { card?: { brand: string | null; last4: string | null } | null } | null };
      };
  customer_details: {
    name: string | null;
    email: string | null;
    address: {
      line1: string | null;
      line2: string | null;
      city: string | null;
      state: string | null;
      postal_code: string | null;
    } | null;
  } | null;
};

export function toCheckoutSession(s: StripeSessionLike): CheckoutSession {
  const intent = s.payment_intent && typeof s.payment_intent === "object" ? s.payment_intent : null;
  const charge = intent?.latest_charge && typeof intent.latest_charge === "object" ? intent.latest_charge : null;
  const card = charge?.payment_method_details?.card ?? null;
  const who = s.customer_details;
  const street = [who?.address?.line1, who?.address?.line2].filter(Boolean).join(", ");

  return {
    id: s.id,
    status: s.status === "complete" || s.status === "expired" ? s.status : "open",
    paid: s.payment_status === "paid",
    url: s.url,
    orderId: s.metadata?.order_id ?? s.client_reference_id ?? null,
    amountCents: s.amount_total,
    paymentIntentId: intent?.id ?? (typeof s.payment_intent === "string" ? s.payment_intent : null),
    card: card ? { brand: card.brand, last4: card.last4 } : null,
    billing: who
      ? {
          name: who.name,
          email: who.email,
          address: street || null,
          city: who.address?.city ?? null,
          state: who.address?.state ?? null,
          zip: who.address?.postal_code ?? null,
        }
      : null,
  };
}
