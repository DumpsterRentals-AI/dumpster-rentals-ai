/**
 * Translate between this site's payment rules and Stripe's shapes.
 * Plain data in, plain data out, so it can be tested without Stripe.
 */
import { consentText } from "./payments.ts";
import type { CardChargeResult, CheckoutSession, NewSession, OverageTerms } from "./payments.ts";

/** Marks a payment page that asked to keep the card. Change it if the agreement's meaning changes. */
export const CARD_CONSENT = "overage-v1";

const termTags = (terms: OverageTerms): Record<string, string> => ({
  card_consent: CARD_CONSENT,
  ton_rate: String(terms.tonRate ?? ""),
  day_rate: String(terms.dayRate ?? ""),
  tons_included: String(terms.tonsIncluded ?? ""),
  days_included: String(terms.daysIncluded ?? ""),
});

const tagNumber = (value: string | undefined): number | null => {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? n : null;
};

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
  const keep = input.overage ?? null;
  // The rates ride along with the payment page, so what is saved with the card is exactly what the page showed.
  const tags = { order_id: input.orderId, order_number: input.orderNumber, ...(keep ? termTags(keep) : {}) };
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
    payment_intent_data: {
      description: `${order}: ${rental}`,
      metadata: tags,
      // Tells Stripe (and the customer's bank) that this card will be charged later without the customer present.
      ...(keep ? { setup_future_usage: "off_session" as const } : {}),
    },
    ...(keep
      ? {
          // A saved card must belong to a Stripe customer.
          customer_creation: "always" as const,
          // Shown beside the Pay button, so the customer agrees before the card is saved.
          custom_text: { submit: { message: consentText(keep) } },
        }
      : {}),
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
  customer?: string | { id: string } | null;
  payment_intent:
    | string
    | null
    | {
        id: string;
        setup_future_usage?: string | null;
        payment_method?: string | { id: string } | null;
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

  const customerId = typeof s.customer === "string" ? s.customer : (s.customer?.id ?? null);
  const method = intent?.payment_method;
  const paymentMethodId = typeof method === "string" ? method : (method?.id ?? null);
  const m = s.metadata ?? {};
  const terms: OverageTerms = {
    tonRate: tagNumber(m.ton_rate),
    dayRate: tagNumber(m.day_rate),
    tonsIncluded: tagNumber(m.tons_included),
    daysIncluded: tagNumber(m.days_included),
  };
  // Only a page that showed the agreement, and that Stripe really saved the card from, counts.
  const kept =
    m.card_consent === CARD_CONSENT &&
    intent?.setup_future_usage === "off_session" &&
    customerId &&
    paymentMethodId &&
    (terms.tonRate !== null || terms.dayRate !== null);

  return {
    id: s.id,
    savedCard: kept ? { customerId, paymentMethodId, terms } : null,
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

/** The parts of a Stripe payment intent read after charging a saved card. */
export type StripeIntentLike = {
  id: string;
  status: string;
  last_payment_error?: { code?: string | null; decline_code?: string | null; message?: string | null } | null;
};

/** What to ask Stripe for when charging a saved card with the customer not present. */
export function chargeParams(input: {
  customerId: string;
  paymentMethodId: string;
  amountCents: number;
  description: string;
  receiptEmail: string | null;
  metadata: Record<string, string>;
}) {
  const email = input.receiptEmail && EMAIL.test(input.receiptEmail) && input.receiptEmail.length <= 200 ? input.receiptEmail : null;
  return {
    amount: input.amountCents,
    currency: "usd",
    customer: input.customerId,
    payment_method: input.paymentMethodId,
    payment_method_types: ["card"],
    off_session: true,
    confirm: true,
    description: input.description,
    metadata: input.metadata,
    // Stripe emails the customer a receipt for the extra charge.
    ...(email ? { receipt_email: email } : {}),
  };
}

/** Read how a charge to a saved card ended. */
export function toChargeResult(intent: StripeIntentLike): CardChargeResult {
  if (intent.status === "succeeded") return { outcome: "charged", paymentIntentId: intent.id };
  if (intent.status === "processing") return { outcome: "processing", paymentIntentId: intent.id };
  const problem = intent.last_payment_error;
  // "requires_action" means the bank wants the customer to approve it, which can't happen when they are not there.
  const code = problem?.decline_code ?? problem?.code ?? (intent.status === "requires_action" ? "authentication_required" : "card_declined");
  return { outcome: "declined", code, message: declineText(code, problem?.message), paymentIntentId: intent.id || null };
}

/** A decline reason in words the owner can pass on. */
export function declineText(code: string, fallback?: string | null): string {
  switch (code) {
    case "authentication_required":
      return "the customer's bank needs them to approve this charge themselves";
    case "insufficient_funds":
      return "not enough funds";
    case "expired_card":
      return "the card has expired";
    case "lost_card":
    case "stolen_card":
    case "pickup_card":
      return "the card was reported lost or stolen";
    default:
      return fallback?.trim() || "the bank refused the charge";
  }
}
