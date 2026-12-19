/**
 * Card payment rules shared by the order payment functions.
 *
 * Nothing here talks to Stripe or the database directly. The functions pass in
 * a Gateway (Stripe) and a Store (the database), so the same rules run in the
 * tests with stand-ins.
 *
 * The rule that matters most: the amount charged is worked out here, on the
 * server, from the live price list. The total the browser saved with the order
 * is only compared against it, never charged.
 */
import { allowedOrigin } from "./site-origins.ts";

/** Stripe will not take a card payment under 50 cents. */
const MIN_CHARGE_CENTS = 50;

/** The value the payments table uses for money that has been collected. */
export const PAID = "captured";
export const PENDING = "pending";
export const FAILED = "failed";

export type OrderForPayment = {
  id: string;
  order_number: string | null;
  status: string;
  zip_code: string;
  size_yards: number;
  pricing_id: string | null;
  total_est: number;
  customer_email: string | null;
  /**
   * A secret the browser sent when it placed the order. The public site key can
   * write it once and can never read it back, so only that browser holds it.
   */
  checkout_token: string | null;
};

export type PriceRow = { id: string; sell_price: number };
export type Pricing = { rows: PriceRow[]; taxRate: number };
export type OrderPrice = { baseCents: number; taxCents: number; totalCents: number };

export type CheckoutSession = {
  id: string;
  /** "open" until the customer pays or the payment page times out. */
  status: "open" | "complete" | "expired";
  paid: boolean;
  url: string | null;
  /** The order this payment page was opened for. Null for a session this site did not create. */
  orderId: string | null;
  amountCents: number | null;
  paymentIntentId: string | null;
  card: { brand: string | null; last4: string | null } | null;
  billing: {
    name: string | null;
    email: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    zip: string | null;
  } | null;
};

export type NewSession = {
  orderId: string;
  orderNumber: string;
  sizeYards: number;
  baseCents: number;
  taxCents: number;
  email: string | null;
  successUrl: string;
  cancelUrl: string;
  /** The same key always returns the same payment page, so a double click cannot open two. */
  idempotencyKey: string;
};

export interface Gateway {
  createSession(input: NewSession): Promise<{ id: string; url: string | null }>;
  /** Null when Stripe has no such session. */
  getSession(id: string): Promise<CheckoutSession | null>;
}

export type PaymentRow = { id: string; status: string; processor_ref: string | null };

export type PaymentPatch = {
  status: string;
  processor_txn_id?: string | null;
  card_brand?: string | null;
  card_last4?: string | null;
  billing_name?: string | null;
  billing_email?: string | null;
  billing_address?: string | null;
  billing_city?: string | null;
  billing_state?: string | null;
  billing_zip?: string | null;
  captured_at?: string | null;
};

export type PaymentInsert = PaymentPatch & {
  order_id: string;
  amount: number;
  processor_ref: string;
};

export interface Store {
  getOrder(id: string): Promise<OrderForPayment | null>;
  /** Active price rows for a ZIP and size, and that ZIP's tax rate. */
  getPricing(zip: string, sizeYards: number): Promise<Pricing>;
  listPayments(orderId: string): Promise<PaymentRow[]>;
  findPaymentBySession(sessionId: string): Promise<PaymentRow | null>;
  insertPayment(row: PaymentInsert): Promise<void>;
  updatePayment(id: string, patch: PaymentPatch): Promise<void>;
}

export type Deps = {
  gateway: Gateway;
  store: Store;
  /** Extra site addresses from the CHECKOUT_ALLOWED_ORIGINS secret. */
  extraOrigins?: string;
  now?: () => Date;
  /** Where a failed database write is reported. The customer's answer does not depend on it. */
  log?: (message: string, error: unknown) => void;
};

export type Reply = { status: number; body: Record<string, unknown> };

const reply = (status: number, body: Record<string, unknown>): Reply => ({ status, body });
const refuse = (status: number, code: string, error: string): Reply => reply(status, { code, error });

export const toCents = (dollars: number): number => Math.round((Number(dollars) || 0) * 100);
const round2 = (n: number) => Math.round(n * 100) / 100;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION_ID = /^cs_[A-Za-z0-9_]{8,250}$/;

/** Compare two secrets without stopping at the first difference. */
function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Work out what an order costs from the live price list, the same way the
 * booking page does: the order's own price row when it is still active,
 * otherwise the lowest active price for that ZIP and size, plus the ZIP's tax.
 *
 * Returns "price-changed" when the result is not the total the customer was
 * shown, so nobody is charged an amount they did not agree to.
 */
export function priceOrder(
  order: Pick<OrderForPayment, "pricing_id" | "total_est">,
  pricing: Pricing,
): OrderPrice | "no-price" | "price-changed" {
  const rows = pricing.rows.filter((r) => Number.isFinite(r.sell_price) && r.sell_price > 0);
  if (rows.length === 0) return "no-price";

  const row =
    rows.find((r) => r.id === order.pricing_id) ??
    rows.reduce((lowest, r) => (r.sell_price < lowest.sell_price ? r : lowest));

  const taxRate = Math.max(0, Number(pricing.taxRate) || 0);
  const baseCents = toCents(row.sell_price);
  const taxCents = toCents(round2(row.sell_price * taxRate));
  const totalCents = baseCents + taxCents;

  if (totalCents < MIN_CHARGE_CENTS) return "no-price";
  if (totalCents !== toCents(order.total_est)) return "price-changed";
  return { baseCents, taxCents, totalCents };
}

/** Save how a payment page ended. A collected payment is never changed back. */
async function recordOutcome(
  deps: Deps,
  orderId: string,
  session: CheckoutSession,
  outcome: typeof PAID | typeof FAILED,
): Promise<void> {
  const row = await deps.store.findPaymentBySession(session.id);
  if (row?.status === PAID || row?.status === outcome) return;

  if (outcome === FAILED) {
    if (row) await deps.store.updatePayment(row.id, { status: FAILED });
    return;
  }

  const patch: PaymentPatch = {
    status: PAID,
    processor_txn_id: session.paymentIntentId,
    card_brand: session.card?.brand ?? null,
    card_last4: session.card?.last4 ?? null,
    billing_name: session.billing?.name ?? null,
    billing_email: session.billing?.email ?? null,
    billing_address: session.billing?.address ?? null,
    billing_city: session.billing?.city ?? null,
    billing_state: session.billing?.state ?? null,
    billing_zip: session.billing?.zip ?? null,
    captured_at: (deps.now?.() ?? new Date()).toISOString(),
  };
  if (row) {
    await deps.store.updatePayment(row.id, patch);
  } else {
    // The pending row was never written. Stripe took the money, so record it.
    await deps.store.insertPayment({
      ...patch,
      order_id: orderId,
      amount: (session.amountCents ?? 0) / 100,
      processor_ref: session.id,
    });
  }
}

/** Record the outcome, but never let a database problem change what the customer is told. */
async function recordQuietly(
  deps: Deps,
  orderId: string,
  session: CheckoutSession,
  outcome: typeof PAID | typeof FAILED,
): Promise<void> {
  try {
    await recordOutcome(deps, orderId, session, outcome);
  } catch (error) {
    deps.log?.(`Could not save the payment result for session ${session.id}`, error);
  }
}

/**
 * Open a card payment page for an order and return its address.
 * Body: { orderId, token, origin } where token is the secret the browser sent
 * when it placed the order and origin is the site the customer is on.
 *
 * An order id is not a secret: the public site key can list them. So the id
 * alone opens nothing. The caller must also hold that order's token.
 */
export async function startCheckout(body: Record<string, unknown> | null, deps: Deps): Promise<Reply> {
  const orderId = typeof body?.orderId === "string" && UUID.test(body.orderId) ? body.orderId.toLowerCase() : null;
  const token = typeof body?.token === "string" && UUID.test(body.token) ? body.token.toLowerCase() : null;
  if (!orderId || !token) return refuse(400, "bad-request", "Say which order to pay for.");

  const origin = allowedOrigin(body?.origin, deps.extraOrigins);
  if (!origin) return refuse(400, "bad-origin", "Payments can't be started from this address.");

  const order = await deps.store.getOrder(orderId);
  // One answer for "no such order" and "not your order", so ids cannot be tested one by one.
  const held = order?.checkout_token?.toLowerCase();
  if (!order || !held || !sameSecret(held, token)) return refuse(404, "no-order", "We couldn't find that order.");
  if (order.status === "cancelled") return refuse(409, "cancelled", "This order was cancelled.");

  const payments = await deps.store.listPayments(orderId);
  if (payments.some((p) => p.status === PAID)) return refuse(409, "paid", "This order is already paid.");

  // A payment page may already be open for this order. Use it again rather than opening a second.
  for (const payment of payments) {
    if (payment.status !== PENDING || !payment.processor_ref) continue;
    const session = await deps.gateway.getSession(payment.processor_ref);
    if (!session || session.status === "expired") {
      await deps.store.updatePayment(payment.id, { status: FAILED });
      continue;
    }
    if (session.paid) {
      await recordQuietly(deps, orderId, session, PAID);
      return refuse(409, "paid", "This order is already paid.");
    }
    if (session.status === "open" && session.url) return reply(200, { url: session.url });
    return refuse(409, "processing", "A payment for this order is still being processed.");
  }

  const price = priceOrder(order, await deps.store.getPricing(order.zip_code, order.size_yards));
  if (price === "no-price") {
    return refuse(409, "no-price", "This order can't be paid online. Please call us.");
  }
  if (price === "price-changed") {
    return refuse(409, "price-changed", "The price for this order has changed. Please book again or call us.");
  }

  const session = await deps.gateway.createSession({
    orderId,
    orderNumber: order.order_number ?? "",
    sizeYards: order.size_yards,
    baseCents: price.baseCents,
    taxCents: price.taxCents,
    email: order.customer_email,
    successUrl: `${origin}/order/payment?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${origin}/order/payment?order=${orderId}&cancelled=1`,
    // One key per order and attempt, whichever of the site's addresses the customer is on.
    // Stripe answers a second request with the first page, or refuses it, but never opens another.
    idempotencyKey: `order-${orderId}-${price.totalCents}-${payments.length}`,
  });
  if (!session.url) return refuse(502, "no-page", "The payment page didn't open. Please try again.");

  if (!(await deps.store.findPaymentBySession(session.id))) {
    await deps.store.insertPayment({
      order_id: orderId,
      amount: price.totalCents / 100,
      processor_ref: session.id,
      status: PENDING,
    });
  }
  return reply(200, { url: session.url });
}

/**
 * Tell the customer how their payment page ended, and save the result.
 * Body: { sessionId } from the address Stripe sent them back to.
 */
export async function confirmPayment(body: Record<string, unknown> | null, deps: Deps): Promise<Reply> {
  const sessionId = typeof body?.sessionId === "string" && SESSION_ID.test(body.sessionId) ? body.sessionId : null;
  if (!sessionId) return refuse(400, "bad-request", "Missing the payment reference.");

  const session = await deps.gateway.getSession(sessionId);
  if (!session?.orderId) return refuse(404, "no-payment", "We couldn't find that payment.");

  const order = await deps.store.getOrder(session.orderId);
  if (!order) return refuse(404, "no-order", "We couldn't find the order for that payment.");

  const summary = {
    orderId: order.id,
    orderNumber: order.order_number,
    total: (session.amountCents ?? toCents(order.total_est)) / 100,
  };

  if (session.paid) {
    await recordQuietly(deps, order.id, session, PAID);
    return reply(200, { status: "paid", ...summary, card: session.card });
  }
  if (session.status === "expired") {
    await recordQuietly(deps, order.id, session, FAILED);
    return reply(200, { status: "expired", ...summary });
  }
  return reply(200, { status: session.status === "open" ? "open" : "processing", ...summary });
}

const PAID_EVENTS = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
const FAILED_EVENTS = ["checkout.session.expired", "checkout.session.async_payment_failed"];

/**
 * Apply a notice from Stripe. This is what records a payment when the customer
 * closes the tab before coming back to the site. Unlike the customer-facing
 * calls, a database failure is passed on, so Stripe sends the notice again.
 */
export async function applyStripeEvent(
  event: { type: string; sessionId: string | null },
  deps: Deps,
): Promise<Reply> {
  const known = PAID_EVENTS.includes(event.type) || FAILED_EVENTS.includes(event.type);
  if (!known || !event.sessionId) return reply(200, { received: true, handled: false });

  // Read the session back from Stripe: the notice itself has no card details.
  const session = await deps.gateway.getSession(event.sessionId);
  if (!session?.orderId || !UUID.test(session.orderId)) return reply(200, { received: true, handled: false });

  if (session.paid) await recordOutcome(deps, session.orderId, session, PAID);
  else if (FAILED_EVENTS.includes(event.type)) await recordOutcome(deps, session.orderId, session, FAILED);
  else return reply(200, { received: true, handled: false });

  return reply(200, { received: true, handled: true });
}
