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

export type PriceRow = {
  id: string;
  sell_price: number;
  /** What the price list says extra weight and extra days cost. Missing on a row that does not say. */
  tonRate?: number | null;
  dayRate?: number | null;
  tonsIncluded?: number | null;
  daysIncluded?: number | null;
};

/**
 * The extra charges a customer agrees to when their card is saved: dollars per
 * ton over the included weight, and dollars per day past the rental period.
 * A null rate means that kind of extra charge was not agreed and can't be made.
 */
export type OverageTerms = {
  tonRate: number | null;
  dayRate: number | null;
  tonsIncluded: number | null;
  daysIncluded: number | null;
};

/** A card saved with Stripe at checkout, and the terms the customer was shown when it was saved. */
export type SavedCard = {
  customerId: string;
  paymentMethodId: string;
  terms: OverageTerms;
};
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
  /** Set when the customer paid on a page that asked to keep the card for extra charges. */
  savedCard?: SavedCard | null;
};

export type NewSession = {
  orderId: string;
  orderNumber: string;
  sizeYards: number;
  baseCents: number;
  taxCents: number;
  email: string | null;
  /** When set, the payment page says the card is kept for these charges and Stripe saves it. */
  overage?: OverageTerms | null;
  successUrl: string;
  cancelUrl: string;
  /** The same key always returns the same payment page, so a double click cannot open two. */
  idempotencyKey: string;
};

export interface Gateway {
  createSession(input: NewSession): Promise<{ id: string; url: string | null }>;
  /** Null when Stripe has no such session. */
  getSession(id: string): Promise<CheckoutSession | null>;
  /** Charge a saved card. Throws when Stripe could not be reached, so the result is not known. */
  chargeSavedCard?(input: CardCharge): Promise<CardChargeResult>;
}

/** A charge to a saved card, made later with the customer not present. */
export type CardCharge = {
  customerId: string;
  paymentMethodId: string;
  amountCents: number;
  description: string;
  receiptEmail: string | null;
  metadata: Record<string, string>;
  /** The same key never charges twice (Stripe keeps keys for 24 hours). */
  idempotencyKey: string;
};

export type CardChargeResult =
  | { outcome: "charged"; paymentIntentId: string }
  /** The bank said no, or wants the customer to approve it in person. Nothing was taken. */
  | { outcome: "declined"; code: string; message: string; paymentIntentId: string | null }
  /** Stripe accepted it but has not settled it yet. */
  | { outcome: "processing"; paymentIntentId: string };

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

export type SavedCardRow = SavedCard & {
  order_id: string;
  card_brand: string | null;
  card_last4: string | null;
  consent_text: string;
  consented_at: string;
};

export type OverageRow = {
  id: string;
  order_id: string;
  request_id: string;
  extra_tons: number;
  extra_days: number;
  amount: number;
  repeat_seq: number;
  status: string;
  processor_txn_id: string | null;
  failure_code: string | null;
  failure_message: string | null;
  created_at: string;
};

export type OverageInsert = {
  order_id: string;
  request_id: string;
  extra_tons: number;
  extra_days: number;
  ton_rate: number | null;
  day_rate: number | null;
  amount: number;
  /** 0 for the first charge of these amounts on an order. The database allows one live charge per number. */
  repeat_seq: number;
  note: string | null;
};

export type OveragePatch = {
  status: string;
  processor_txn_id?: string | null;
  failure_code?: string | null;
  failure_message?: string | null;
  captured_at?: string | null;
};

export interface Store {
  getOrder(id: string): Promise<OrderForPayment | null>;
  /** Active price rows for a ZIP and size, and that ZIP's tax rate. */
  getPricing(zip: string, sizeYards: number): Promise<Pricing>;
  listPayments(orderId: string): Promise<PaymentRow[]>;
  findPaymentBySession(sessionId: string): Promise<PaymentRow | null>;
  insertPayment(row: PaymentInsert): Promise<void>;
  updatePayment(id: string, patch: PaymentPatch): Promise<void>;
  /** Keep the saved card for an order. An order that already has one keeps it. */
  saveCard?(row: SavedCardRow): Promise<void>;
  getSavedCard?(orderId: string): Promise<SavedCardRow | null>;
  findOrderByNumber?(orderNumber: string): Promise<OrderForPayment | null>;
  findOverageByRequest?(requestId: string): Promise<OverageRow | null>;
  listOverages?(orderId: string): Promise<OverageRow[]>;
  /** Null when the database refused it as a second copy of a charge that is already there. */
  insertOverage?(row: OverageInsert): Promise<OverageRow | null>;
  updateOverage?(id: string, patch: OveragePatch): Promise<void>;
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
export function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** The price row an order is charged from: its own when still active, otherwise the lowest for its ZIP and size. */
function priceRow(order: Pick<OrderForPayment, "pricing_id">, pricing: Pricing): PriceRow | null {
  const rows = pricing.rows.filter((r) => Number.isFinite(r.sell_price) && r.sell_price > 0);
  if (rows.length === 0) return null;
  return (
    rows.find((r) => r.id === order.pricing_id) ??
    rows.reduce((lowest, r) => (r.sell_price < lowest.sell_price ? r : lowest))
  );
}

const positive = (n: unknown): number | null => {
  const value = Number(n);
  return n != null && Number.isFinite(value) && value > 0 ? round2(value) : null;
};

/**
 * The extra-charge rates for an order, from the same price row it is charged
 * from. Null when the price list gives no rate, so the card is not saved.
 */
export function overageTerms(order: Pick<OrderForPayment, "pricing_id">, pricing: Pricing): OverageTerms | null {
  const row = priceRow(order, pricing);
  const tonRate = positive(row?.tonRate);
  const dayRate = positive(row?.dayRate);
  if (!row || (tonRate === null && dayRate === null)) return null;
  return { tonRate, dayRate, tonsIncluded: positive(row.tonsIncluded), daysIncluded: positive(row.daysIncluded) };
}

const dollars = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);

/** The words the customer agrees to when their card is saved. Shown on the payment page and kept with the card. */
export function consentText(terms: OverageTerms): string {
  const parts: string[] = [];
  if (terms.tonRate !== null) {
    parts.push(
      `${dollars(terms.tonRate)} for each ton${terms.tonsIncluded !== null ? ` over the ${terms.tonsIncluded} included` : " over the included weight"}`,
    );
  }
  if (terms.dayRate !== null) {
    parts.push(
      `${dollars(terms.dayRate)} for each day${terms.daysIncluded !== null ? ` past the ${terms.daysIncluded}-day rental` : " past the rental period"}`,
    );
  }
  return `By paying, you agree that we will save this card and may charge it after pickup for extras on this order only: ${parts.join(", and ")}. We email a receipt for any extra charge.`;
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
  const row = priceRow(order, pricing);
  if (!row) return "no-price";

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
  await recordPayment(deps, orderId, session, outcome);

  // After the payment, so trouble saving the card never hides money that was collected.
  // Runs on every notice, so a card that could not be saved the first time is saved on the next.
  if (outcome === PAID && session.paid && session.savedCard && deps.store.saveCard) {
    await deps.store.saveCard({
      ...session.savedCard,
      order_id: orderId,
      card_brand: session.card?.brand ?? null,
      card_last4: session.card?.last4 ?? null,
      consent_text: consentText(session.savedCard.terms),
      consented_at: (deps.now?.() ?? new Date()).toISOString(),
    });
  }
}

async function recordPayment(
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

  const pricing = await deps.store.getPricing(order.zip_code, order.size_yards);
  const price = priceOrder(order, pricing);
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
    overage: overageTerms(order, pricing),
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

/* ---------- extra charges to a saved card ---------- */

/** Stripe forgets an idempotency key after 24 hours. Past this, the same request could charge again. */
const KEY_SAFE_MS = 23 * 60 * 60 * 1000;
const MAX_EXTRA_TONS = 50;
const MAX_EXTRA_DAYS = 365;
/** The most one extra charge can be, unless the function is told otherwise. Stops a typo becoming a large charge. */
export const DEFAULT_MAX_OVERAGE_CENTS = 150_000;
const ORDER_NUMBER = /^[A-Za-z0-9][A-Za-z0-9-]{1,40}$/;

export const CHARGED = PAID;

export type OverageDeps = Deps & { maxChargeCents?: number };

/** What extra weight and days cost at the rates the customer agreed to. Null when a rate was not agreed. */
export function overageCents(terms: OverageTerms, extraTons: number, extraDays: number): number | null {
  if ((extraTons > 0 && terms.tonRate === null) || (extraDays > 0 && terms.dayRate === null)) return null;
  return Math.round(extraTons * (terms.tonRate ?? 0) * 100) + extraDays * toCents(terms.dayRate ?? 0);
}

/** Accepts a number with at most two decimal places, from 0 up to `max`. */
function amountOf(value: unknown, max: number, whole: boolean): number | null {
  if (value === undefined || value === null) return 0;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > max) return null;
  if (whole ? !Number.isInteger(value) : Math.abs(value * 100 - Math.round(value * 100)) > 1e-6) return null;
  return whole ? value : round2(value);
}

/**
 * Charge an order's saved card for extra weight or extra days.
 * Body: { requestId, orderId or orderNumber, extraTons, extraDays, note?, repeat?, dryRun? }
 *
 * This is for the business only. The function that calls it checks the
 * owner's secret first; nothing on the public site can reach it.
 *
 * The amount is never sent in. It is worked out here from the rates the
 * customer was shown when the card was saved.
 *
 * Three things stand between a slip and a second charge:
 *   1. requestId. Sending the same request again returns the first result.
 *   2. A second request for the same order and the same extras is refused
 *      unless it says `repeat: true`, and the database enforces that too.
 *   3. Stripe is given one key per charge, so a retry never charges twice.
 *
 * A declined card is recorded and reported; it is not retried automatically.
 */
export async function chargeOverage(body: Record<string, unknown> | null, deps: OverageDeps): Promise<Reply> {
  const { gateway, store } = deps;
  if (
    !gateway.chargeSavedCard ||
    !store.getSavedCard ||
    !store.findOverageByRequest ||
    !store.listOverages ||
    !store.insertOverage ||
    !store.updateOverage
  ) {
    return refuse(503, "not-set-up", "Extra charges are not set up.");
  }

  const requestId = typeof body?.requestId === "string" && UUID.test(body.requestId) ? body.requestId.toLowerCase() : null;
  const dryRun = body?.dryRun === true;
  if (!requestId && !dryRun) return refuse(400, "bad-request", "Send a requestId (a new UUID for each new charge).");

  const extraTons = amountOf(body?.extraTons, MAX_EXTRA_TONS, false);
  const extraDays = amountOf(body?.extraDays, MAX_EXTRA_DAYS, true);
  if (extraTons === null || extraDays === null) {
    return refuse(400, "bad-request", `extraTons must be 0 to ${MAX_EXTRA_TONS} with at most two decimals, and extraDays a whole number from 0 to ${MAX_EXTRA_DAYS}.`);
  }
  if (extraTons === 0 && extraDays === 0) return refuse(400, "bad-request", "Say how many extra tons or extra days to charge for.");

  const orderId = typeof body?.orderId === "string" && UUID.test(body.orderId) ? body.orderId.toLowerCase() : null;
  const orderNumber = typeof body?.orderNumber === "string" && ORDER_NUMBER.test(body.orderNumber) ? body.orderNumber : null;
  const order = orderId
    ? await store.getOrder(orderId)
    : orderNumber && store.findOrderByNumber
      ? await store.findOrderByNumber(orderNumber)
      : null;
  if (!order) return refuse(404, "no-order", "No such order. Send orderId or orderNumber.");

  const card = await store.getSavedCard(order.id);
  if (!card) {
    return refuse(409, "no-card", "This order has no saved card. It was paid before cards were saved, or not paid online. Send an invoice instead.");
  }

  const amountCents = overageCents(card.terms, extraTons, extraDays);
  if (amountCents === null) {
    return refuse(409, "not-agreed", "The customer was not shown a rate for that kind of extra charge, so it can't be charged to the card.");
  }
  if (amountCents < MIN_CHARGE_CENTS) return refuse(400, "too-little", "That comes to less than Stripe's 50 cent minimum.");
  const cap = deps.maxChargeCents ?? DEFAULT_MAX_OVERAGE_CENTS;
  if (amountCents > cap) {
    return refuse(400, "too-much", `That comes to $${(amountCents / 100).toFixed(2)}, over the $${(cap / 100).toFixed(2)} limit for one extra charge.`);
  }

  const summary = {
    orderId: order.id,
    orderNumber: order.order_number,
    extraTons,
    extraDays,
    tonRate: card.terms.tonRate,
    dayRate: card.terms.dayRate,
    amount: amountCents / 100,
    card: { brand: card.card_brand, last4: card.card_last4 },
  };

  const sameExtras = (row: OverageRow) => Number(row.extra_tons) === extraTons && Number(row.extra_days) === extraDays;
  const live = (await store.listOverages(order.id)).filter((row) => row.status !== FAILED);
  const alike = live.filter(sameExtras);

  if (dryRun) {
    return reply(200, { status: "preview", ...summary, alreadyCharged: alike.length, charged: false });
  }

  let row = await store.findOverageByRequest(requestId as string);
  if (row) {
    if (row.order_id !== order.id || !sameExtras(row)) {
      return refuse(409, "request-reused", "That requestId was already used for a different charge. Use a new one.");
    }
    if (row.status === CHARGED) return reply(200, { status: "charged", ...summary, charged: true, repeated: true, chargeId: row.id });
    if (row.status === FAILED) {
      return reply(402, {
        status: "declined",
        code: "declined",
        declineCode: row.failure_code,
        error: `This request was already declined: ${row.failure_message ?? "the card was refused"}. Nothing was charged. To try again, send a new requestId.`,
        ...summary,
        charged: false,
        chargeId: row.id,
      });
    }
    const age = (deps.now?.() ?? new Date()).getTime() - new Date(row.created_at).getTime();
    if (!(age < KEY_SAFE_MS)) {
      return refuse(409, "check-stripe", "This charge was started over 23 hours ago and never finished. Look it up in Stripe before doing anything else, because it can no longer be retried safely.");
    }
  } else {
    if (alike.length > 0 && body?.repeat !== true) {
      return refuse(409, "duplicate", "This order already has a charge for exactly these extras. If a second one is really meant, send it again with repeat: true.");
    }
    row = await store.insertOverage({
      order_id: order.id,
      request_id: requestId as string,
      extra_tons: extraTons,
      extra_days: extraDays,
      ton_rate: card.terms.tonRate,
      day_rate: card.terms.dayRate,
      amount: amountCents / 100,
      repeat_seq: alike.length ? Math.max(...alike.map((r) => Number(r.repeat_seq) || 0)) + 1 : 0,
      note: typeof body?.note === "string" ? body.note.slice(0, 500) : null,
    });
    if (!row) return refuse(409, "duplicate", "The same charge was started a moment ago. Nothing new was charged.");
  }

  const label = order.order_number ? `Order ${order.order_number}` : "Dumpster rental order";
  const what = [
    extraTons > 0 ? `${extraTons} extra ton${extraTons === 1 ? "" : "s"}` : null,
    extraDays > 0 ? `${extraDays} extra day${extraDays === 1 ? "" : "s"}` : null,
  ]
    .filter(Boolean)
    .join(" and ");

  // If Stripe can't be reached this throws and the row stays pending: the same requestId can be sent again.
  const result = await gateway.chargeSavedCard({
    customerId: card.customerId,
    paymentMethodId: card.paymentMethodId,
    amountCents,
    description: `${label}: ${what}`,
    receiptEmail: order.customer_email,
    metadata: { order_id: order.id, order_number: order.order_number ?? "", overage_id: row.id, kind: "overage" },
    idempotencyKey: `overage-${row.id}`,
  });

  if (result.outcome === "declined") {
    await store.updateOverage(row.id, {
      status: FAILED,
      processor_txn_id: result.paymentIntentId,
      failure_code: result.code,
      failure_message: result.message.slice(0, 500),
    });
    return reply(402, {
      status: "declined",
      code: "declined",
      declineCode: result.code,
      error: `The card was declined (${result.message}). Nothing was charged. Ask the customer for another way to pay, or try again later with a new requestId.`,
      ...summary,
      charged: false,
      chargeId: row.id,
    });
  }

  if (result.outcome === "processing") {
    await store.updateOverage(row.id, { status: PENDING, processor_txn_id: result.paymentIntentId });
    return reply(202, { status: "processing", ...summary, charged: false, chargeId: row.id });
  }

  await store.updateOverage(row.id, {
    status: CHARGED,
    processor_txn_id: result.paymentIntentId,
    captured_at: (deps.now?.() ?? new Date()).toISOString(),
  });
  return reply(200, { status: "charged", ...summary, charged: true, repeated: false, chargeId: row.id });
}
