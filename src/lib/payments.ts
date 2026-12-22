/**
 * Browser side of card payment.
 *
 * The amount is never decided here. The `order-checkout` function works it out
 * from the price list and opens a Stripe payment page; the customer comes back
 * to /order/payment, where `order-payment` says how it ended.
 */
import { supabase } from "@/integrations/supabase/client";

/** Why a payment page could not be opened. */
export type CheckoutProblem = "paid" | "processing" | "cancelled" | "price" | "unavailable" | "locked" | "failed";

export type CheckoutStart = { url: string } | { problem: CheckoutProblem };

export type PaymentStatus = {
  status: "paid" | "open" | "expired" | "processing";
  orderId: string;
  orderNumber: string | null;
  total: number;
  card: { brand: string | null; last4: string | null } | null;
};

const ORDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION_ID = /^cs_[A-Za-z0-9_]{8,250}$/;

export const isOrderId = (value: unknown): value is string => typeof value === "string" && ORDER_ID.test(value);
export const isSessionId = (value: unknown): value is string => typeof value === "string" && SESSION_ID.test(value);

/** Turn the function's refusal code into the short list the pages handle. */
export function problemFromCode(code: unknown): CheckoutProblem {
  switch (code) {
    case "paid":
    case "processing":
    case "cancelled":
      return code;
    case "no-price":
    case "price-changed":
      return "price";
    case "not-set-up":
      return "unavailable";
    // The order's secret is missing or wrong. Asking again from this browser gives the same answer.
    case "no-order":
      return "locked";
    default:
      return "failed";
  }
}

/** What to tell the customer, and whether pressing "Pay now" again can help. */
export function problemText(problem: CheckoutProblem): { text: string; canRetry: boolean } {
  switch (problem) {
    case "paid":
      return { text: "This order is already paid. There's nothing more to do.", canRetry: false };
    case "processing":
      return {
        text: "A payment for this order is still going through. Give it a minute before trying again.",
        canRetry: true,
      };
    case "cancelled":
      return { text: "This order was cancelled, so it can't be paid online.", canRetry: false };
    case "price":
      return {
        text: "The price for this order changed after you booked, so we did not open a payment page. Please email us and we'll sort it out.",
        canRetry: false,
      };
    case "unavailable":
      return {
        text: "Card payment isn't available online right now. Your order is saved. Please email us to arrange payment.",
        canRetry: false,
      };
    case "locked":
      return {
        text: "This order can only be paid online in the browser tab it was booked in. Please email us and we'll arrange payment.",
        canRetry: false,
      };
    default:
      return { text: "We couldn't open the payment page. Please try again.", canRetry: true };
  }
}

/** Read the reply to "open a payment page". Only a secure web address is accepted. */
export function readCheckoutStart(data: unknown): CheckoutStart {
  const url = (data as { url?: unknown } | null)?.url;
  if (typeof url === "string") {
    try {
      if (new URL(url).protocol === "https:") return { url };
    } catch {
      // Not an address at all.
    }
  }
  return { problem: "failed" };
}

const STATUSES = ["paid", "open", "expired", "processing"] as const;

/** Read the reply to "how did this payment end?". Null when it is not a usable answer. */
export function readPaymentStatus(data: unknown): PaymentStatus | null {
  const d = data as Record<string, unknown> | null;
  const status = STATUSES.find((s) => s === d?.status);
  if (!d || !status || !isOrderId(d.orderId)) return null;
  const total = Number(d.total);
  if (!Number.isFinite(total) || total < 0) return null;
  const card = d.card as { brand?: unknown; last4?: unknown } | null | undefined;
  return {
    status,
    orderId: d.orderId,
    orderNumber: typeof d.orderNumber === "string" && d.orderNumber ? d.orderNumber : null,
    total,
    card: card
      ? {
          brand: typeof card.brand === "string" ? card.brand : null,
          last4: typeof card.last4 === "string" ? card.last4 : null,
        }
      : null,
  };
}

/** The function answers a refusal with { code }. Pull it out of the failed call. */
async function refusalCode(error: unknown): Promise<string | null> {
  const context = (error as { context?: unknown } | null)?.context;
  if (!(context instanceof Response)) return null;
  try {
    const body = (await context.clone().json()) as { code?: unknown } | null;
    return typeof body?.code === "string" ? body.code : null;
  } catch {
    return null;
  }
}

/** Is card payment set up on this site? False on any doubt, so booking carries on without it. */
export async function checkoutEnabled(): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke("order-checkout", {
      body: { check: true },
      timeout: 8_000,
    });
    return !error && (data as { enabled?: unknown } | null)?.enabled === true;
  } catch {
    return false;
  }
}

/**
 * Ask for a payment page for a saved order. `token` is the secret this browser
 * saved with the order; knowing the order's id alone opens nothing.
 */
export async function startCheckout(orderId: string, token: string | null): Promise<CheckoutStart> {
  if (!isOrderId(token)) return { problem: "locked" };
  try {
    const { data, error } = await supabase.functions.invoke("order-checkout", {
      body: { orderId, token, origin: window.location.origin },
      timeout: 20_000,
    });
    if (error) return { problem: problemFromCode(await refusalCode(error)) };
    return readCheckoutStart(data);
  } catch {
    return { problem: "failed" };
  }
}

/** How did the payment page end? Null when it could not be checked. */
export async function fetchPaymentStatus(sessionId: string): Promise<PaymentStatus | null> {
  try {
    const { data, error } = await supabase.functions.invoke("order-payment", {
      body: { sessionId },
      timeout: 20_000,
    });
    return error ? null : readPaymentStatus(data);
  } catch {
    return null;
  }
}

export type OrderBrief = { orderNumber: string | null; total: number };

/** Read one row of the reply to "what are this order's number and total?". */
export function readOrderBrief(data: unknown): OrderBrief | null {
  const row = (Array.isArray(data) ? data[0] : data) as { order_number?: unknown; total_est?: unknown } | null | undefined;
  if (!row || typeof row !== "object") return null;
  const total = Number(row.total_est);
  if (!Number.isFinite(total) || total < 0) return null;
  return { orderNumber: typeof row.order_number === "string" && row.order_number ? row.order_number : null, total };
}

/** Did the database say it has no such lookup yet? */
export function lookupMissing(error: { code?: string } | null): boolean {
  return error?.code === "PGRST202";
}

/**
 * The order's number and total, for the confirmation and beside the "Pay now"
 * button. The public key can't read the orders table: it asks the database's
 * `order_brief` lookup, which answers only for the order's own secret.
 * Null when it could not be read.
 */
export async function fetchOrderBrief(orderId: string, token: string | null): Promise<OrderBrief | null> {
  try {
    if (isOrderId(token)) {
      const { data, error } = await supabase.rpc("order_brief", { p_id: orderId, p_token: token });
      if (!error) return readOrderBrief(data);
      if (!lookupMissing(error)) return null;
    }
    // A database that doesn't have the lookup (or the secret) yet still lets the
    // public key read these two columns by id. Once it is locked down this read
    // is refused and the answer is "not known". Safe to delete after that.
    const { data, error } = await supabase
      .from("orders")
      .select("order_number,total_est")
      .eq("id", orderId)
      .maybeSingle();
    return error ? null : readOrderBrief(data);
  } catch {
    return null;
  }
}

/* ---------- what this browser tab remembers about the order ---------- */

export const ORDER_SUMMARY_KEY = "dra-order-summary";

/**
 * Kept for this tab only, so the page the customer returns to after paying can
 * offer the calendar file, and so "Pay now" still works after a reload.
 * No name, phone, email or address is stored.
 */
export type OrderSummary = {
  orderId: string;
  /** The order's secret (see `startCheckout`). It leaves with the tab. */
  token?: string;
  orderNumber: string;
  total: number;
  sizeYards: number;
  /** "YYYY-MM-DD" */
  deliveryDate: string;
  rentalDays: number;
  spot: "driveway" | "street";
  paid?: boolean;
};

export function saveOrderSummary(summary: OrderSummary): void {
  try {
    sessionStorage.setItem(ORDER_SUMMARY_KEY, JSON.stringify(summary));
  } catch {
    // Private browsing can block storage. Payment still works without it.
  }
}

export function readOrderSummary(): OrderSummary | null {
  try {
    const raw = sessionStorage.getItem(ORDER_SUMMARY_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<OrderSummary> | null;
    if (
      !s ||
      !isOrderId(s.orderId) ||
      typeof s.orderNumber !== "string" ||
      typeof s.total !== "number" ||
      typeof s.sizeYards !== "number" ||
      typeof s.deliveryDate !== "string" ||
      typeof s.rentalDays !== "number"
    ) {
      return null;
    }
    return {
      orderId: s.orderId,
      ...(isOrderId(s.token) ? { token: s.token } : {}),
      orderNumber: s.orderNumber,
      total: s.total,
      sizeYards: s.sizeYards,
      deliveryDate: s.deliveryDate,
      rentalDays: s.rentalDays,
      spot: s.spot === "street" ? "street" : "driveway",
      paid: s.paid === true,
    };
  } catch {
    return null;
  }
}

/** Stop reminding the customer to pay once the payment is in. */
export function markOrderPaid(orderId: string): void {
  const summary = readOrderSummary();
  if (summary && summary.orderId === orderId && !summary.paid) saveOrderSummary({ ...summary, paid: true });
}

/* ---------- display ---------- */

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Exact dollars and cents, for amounts that are charged to a card. */
export const formatMoney = (n: number): string => money.format(Number(n) || 0);

const CARD_NAMES: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
};

/** "Visa ending in 4242". Null when the card's last digits are not known. */
export function cardLabel(card: PaymentStatus["card"]): string | null {
  if (!card?.last4 || !/^\d{4}$/.test(card.last4)) return null;
  return `${CARD_NAMES[card.brand ?? ""] ?? "Card"} ending in ${card.last4}`;
}

/**
 * What the customer is told, before leaving for the payment page, about their
 * card being kept for extra charges. The payment page repeats it beside the Pay
 * button, in the server's own words. Null when the price list gives no rates,
 * in which case the card is not kept.
 */
export function savedCardNotice(size: {
  tonnage_overage_rate?: number | null;
  tonnage_included?: number | null;
  rental_period_overage?: number | null;
  rental_period_days?: number | null;
}): string | null {
  const rate = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null);
  const tonRate = rate(size.tonnage_overage_rate);
  const dayRate = rate(size.rental_period_overage);
  const parts: string[] = [];
  if (tonRate !== null) {
    const included = rate(size.tonnage_included);
    parts.push(`${formatMoney(tonRate)} for each ton${included !== null ? ` over the ${included} included` : " over the included weight"}`);
  }
  if (dayRate !== null) {
    const days = rate(size.rental_period_days);
    parts.push(`${formatMoney(dayRate)} for each day${days !== null ? ` past the ${days}-day rental` : " past the rental period"}`);
  }
  if (parts.length === 0) return null;
  return `Your card is saved with Stripe so we can charge it after pickup for extras on this order only: ${parts.join(", and ")}. We email a receipt for any extra charge.`;
}
