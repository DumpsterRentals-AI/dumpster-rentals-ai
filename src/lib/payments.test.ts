import { beforeEach, describe, expect, it } from "vitest";
import {
  ORDER_SUMMARY_KEY,
  cardLabel,
  formatMoney,
  isOrderId,
  isSessionId,
  lookupMissing,
  markOrderPaid,
  problemFromCode,
  problemText,
  readCheckoutStart,
  readOrderBrief,
  readOrderSummary,
  readPaymentStatus,
  saveOrderSummary,
  startCheckout,
  type OrderSummary,
} from "./payments";
import {
  sessionParams,
  toCheckoutSession,
  usableKey,
  type StripeSessionLike,
} from "../../supabase/functions/_shared/stripe-map";

const ORDER_ID = "0b6f3c1e-58a2-4d0f-9d3e-6a1f2b7c8d90";
const TOKEN = "7d1c2a94-3b5e-4f60-8a71-c2d3e4f5a6b7";

describe("ids from the page address", () => {
  it("accepts an order id and a Stripe session id", () => {
    expect(isOrderId(ORDER_ID)).toBe(true);
    expect(isSessionId("cs_test_a1B2c3D4e5")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isOrderId("BLZ-0042")).toBe(false);
    expect(isOrderId(null)).toBe(false);
    expect(isSessionId("pi_123456789")).toBe(false);
    expect(isSessionId("cs_<script>")).toBe(false);
    expect(isSessionId(null)).toBe(false);
  });
});

describe("problemFromCode", () => {
  it("keeps the refusals the pages explain", () => {
    expect(problemFromCode("paid")).toBe("paid");
    expect(problemFromCode("processing")).toBe("processing");
    expect(problemFromCode("cancelled")).toBe("cancelled");
  });

  it("groups both price refusals", () => {
    expect(problemFromCode("price-changed")).toBe("price");
    expect(problemFromCode("no-price")).toBe("price");
  });

  it("treats a site without payments as unavailable and anything unknown as a failure", () => {
    expect(problemFromCode("not-set-up")).toBe("unavailable");
    expect(problemFromCode("bad-origin")).toBe("failed");
    expect(problemFromCode(null)).toBe("failed");
  });

  it("treats a missing or wrong order secret as locked, not as something to retry", () => {
    expect(problemFromCode("no-order")).toBe("locked");
    expect(problemText("locked").canRetry).toBe(false);
  });
});

describe("startCheckout", () => {
  it("asks for nothing when this browser does not hold the order's secret", async () => {
    // No network call is made: a real one would fail the test by timing out or throwing.
    expect(await startCheckout(ORDER_ID, null)).toEqual({ problem: "locked" });
    expect(await startCheckout(ORDER_ID, "not-a-secret")).toEqual({ problem: "locked" });
  });
});

describe("problemText", () => {
  it("only offers another try when trying again can help", () => {
    expect(problemText("failed").canRetry).toBe(true);
    expect(problemText("processing").canRetry).toBe(true);
    expect(problemText("paid").canRetry).toBe(false);
    expect(problemText("price").canRetry).toBe(false);
    expect(problemText("cancelled").canRetry).toBe(false);
    expect(problemText("unavailable").canRetry).toBe(false);
  });
});

describe("readCheckoutStart", () => {
  it("returns the payment page address", () => {
    expect(readCheckoutStart({ url: "https://checkout.stripe.com/c/pay/cs_test_1" })).toEqual({
      url: "https://checkout.stripe.com/c/pay/cs_test_1",
    });
  });

  it("refuses anything that is not a secure web address", () => {
    expect(readCheckoutStart({ url: "javascript:alert(1)" })).toEqual({ problem: "failed" });
    expect(readCheckoutStart({ url: "http://checkout.stripe.com/c/pay/cs_test_1" })).toEqual({ problem: "failed" });
    expect(readCheckoutStart({ url: "not an address" })).toEqual({ problem: "failed" });
    expect(readCheckoutStart({})).toEqual({ problem: "failed" });
    expect(readCheckoutStart(null)).toEqual({ problem: "failed" });
  });
});

describe("readPaymentStatus", () => {
  it("reads a paid answer with the card", () => {
    expect(
      readPaymentStatus({
        status: "paid",
        orderId: ORDER_ID,
        orderNumber: "BLZ-0042",
        total: 683.7,
        card: { brand: "visa", last4: "4242" },
      }),
    ).toEqual({
      status: "paid",
      orderId: ORDER_ID,
      orderNumber: "BLZ-0042",
      total: 683.7,
      card: { brand: "visa", last4: "4242" },
    });
  });

  it("reads an unpaid answer with no card", () => {
    expect(readPaymentStatus({ status: "open", orderId: ORDER_ID, orderNumber: null, total: 645 })).toEqual({
      status: "open",
      orderId: ORDER_ID,
      orderNumber: null,
      total: 645,
      card: null,
    });
  });

  it("returns null for an answer it cannot use", () => {
    expect(readPaymentStatus(null)).toBeNull();
    expect(readPaymentStatus({ status: "refunded", orderId: ORDER_ID, total: 1 })).toBeNull();
    expect(readPaymentStatus({ status: "paid", orderId: "nope", total: 1 })).toBeNull();
    expect(readPaymentStatus({ status: "paid", orderId: ORDER_ID, total: "lots" })).toBeNull();
  });
});

describe("the order's number and total", () => {
  it("reads the lookup's reply, which comes as a list of one", () => {
    expect(readOrderBrief([{ order_number: "BLZ-0042", total_est: 683.7 }])).toEqual({ orderNumber: "BLZ-0042", total: 683.7 });
    expect(readOrderBrief({ order_number: "BLZ-0042", total_est: "683.70" })).toEqual({ orderNumber: "BLZ-0042", total: 683.7 });
  });

  it("answers nothing for a wrong secret, which comes back as an empty list", () => {
    expect(readOrderBrief([])).toBeNull();
    expect(readOrderBrief(null)).toBeNull();
  });

  it("refuses a reply that is not an order", () => {
    expect(readOrderBrief([{ order_number: "BLZ-0042" }])).toBeNull();
    expect(readOrderBrief([{ order_number: "BLZ-0042", total_est: -5 }])).toBeNull();
    expect(readOrderBrief("BLZ-0042")).toBeNull();
    expect(readOrderBrief([{ order_number: 42, total_est: 10 }])).toEqual({ orderNumber: null, total: 10 });
  });

  it("only falls back to the old read when the database has no lookup yet", () => {
    expect(lookupMissing({ code: "PGRST202" })).toBe(true);
    expect(lookupMissing({ code: "42501" })).toBe(false);
    expect(lookupMissing(null)).toBe(false);
  });
});

describe("what the tab remembers about the order", () => {
  const summary: OrderSummary = {
    orderId: ORDER_ID,
    orderNumber: "BLZ-0042",
    total: 683.7,
    sizeYards: 20,
    deliveryDate: "2027-01-05",
    rentalDays: 10,
    spot: "driveway",
  };

  beforeEach(() => sessionStorage.clear());

  it("round-trips a summary", () => {
    saveOrderSummary(summary);
    expect(readOrderSummary()).toEqual({ ...summary, paid: false });
  });

  it("stores no contact details", () => {
    saveOrderSummary({ ...summary, token: TOKEN });
    expect(Object.keys(JSON.parse(sessionStorage.getItem(ORDER_SUMMARY_KEY) ?? "{}")).sort()).toEqual(
      ["deliveryDate", "orderId", "orderNumber", "rentalDays", "sizeYards", "spot", "token", "total"].sort(),
    );
  });

  it("keeps the order's secret for this tab, and drops one that is not a secret", () => {
    saveOrderSummary({ ...summary, token: TOKEN });
    expect(readOrderSummary()?.token).toBe(TOKEN);
    sessionStorage.setItem(ORDER_SUMMARY_KEY, JSON.stringify({ ...summary, token: "<script>" }));
    expect(readOrderSummary()).toEqual({ ...summary, paid: false });
  });

  it("keeps the secret when the order is marked paid", () => {
    saveOrderSummary({ ...summary, token: TOKEN });
    markOrderPaid(ORDER_ID);
    expect(readOrderSummary()).toEqual({ ...summary, token: TOKEN, paid: true });
  });

  it("ignores missing or damaged data", () => {
    expect(readOrderSummary()).toBeNull();
    sessionStorage.setItem(ORDER_SUMMARY_KEY, "{not json");
    expect(readOrderSummary()).toBeNull();
    sessionStorage.setItem(ORDER_SUMMARY_KEY, JSON.stringify({ ...summary, orderId: "x" }));
    expect(readOrderSummary()).toBeNull();
  });

  it("marks only the matching order as paid", () => {
    saveOrderSummary(summary);
    markOrderPaid("11111111-2222-4333-8444-555555555555");
    expect(readOrderSummary()?.paid).toBe(false);
    markOrderPaid(ORDER_ID);
    expect(readOrderSummary()?.paid).toBe(true);
  });
});

describe("display", () => {
  it("shows charged amounts to the cent", () => {
    expect(formatMoney(683.7)).toBe("$683.70");
    expect(formatMoney(645)).toBe("$645.00");
  });

  it("names the card", () => {
    expect(cardLabel({ brand: "visa", last4: "4242" })).toBe("Visa ending in 4242");
    expect(cardLabel({ brand: "amex", last4: "0005" })).toBe("American Express ending in 0005");
    expect(cardLabel({ brand: "something_new", last4: "1111" })).toBe("Card ending in 1111");
  });

  it("says nothing about a card it can't describe", () => {
    expect(cardLabel(null)).toBeNull();
    expect(cardLabel({ brand: "visa", last4: null })).toBeNull();
    expect(cardLabel({ brand: "visa", last4: "42<b>" })).toBeNull();
  });
});

describe("which Stripe key switches payments on", () => {
  // Built from pieces so nothing here looks like a real key.
  const live = ["sk", "live", "example"].join("_");
  const test = ["sk", "test", "example"].join("_");
  const restrictedTest = ["rk", "test", "example"].join("_");

  it("uses a live key", () => {
    expect(usableKey(live, false)).toBe(live);
    expect(usableKey(` ${live}\n`, false)).toBe(live);
  });

  it("ignores a test key unless test mode was asked for", () => {
    expect(usableKey(test, false)).toBe("");
    expect(usableKey(restrictedTest, false)).toBe("");
    expect(usableKey(test, true)).toBe(test);
    expect(usableKey(restrictedTest, true)).toBe(restrictedTest);
  });

  it("stays off with no key", () => {
    expect(usableKey(undefined, true)).toBe("");
    expect(usableKey("", false)).toBe("");
  });
});

describe("what we ask Stripe for", () => {
  const input = {
    orderId: ORDER_ID,
    orderNumber: "BLZ-0042",
    sizeYards: 20,
    baseCents: 64500,
    taxCents: 3870,
    email: "pat@example.com",
    successUrl: "https://leesburgdumpsters.com/order/payment?session_id={CHECKOUT_SESSION_ID}",
    cancelUrl: `https://leesburgdumpsters.com/order/payment?order=${ORDER_ID}&cancelled=1`,
    idempotencyKey: "k",
  };

  it("asks for a one-off card payment tagged with the order", () => {
    const p = sessionParams(input);
    expect(p.mode).toBe("payment");
    expect(p.allowed_payment_method_types).toEqual(["card"]);
    expect(p.client_reference_id).toBe(ORDER_ID);
    expect(p.metadata).toEqual({ order_id: ORDER_ID, order_number: "BLZ-0042" });
    expect(p.payment_intent_data.metadata).toEqual(p.metadata);
    expect(p.success_url).toBe(input.successUrl);
    expect(p.cancel_url).toBe(input.cancelUrl);
    expect(p.customer_email).toBe("pat@example.com");
  });

  it("charges the rental and the tax as separate lines that add up", () => {
    const lines = sessionParams(input).line_items;
    expect(lines.map((l) => l.price_data.product_data.name)).toEqual(["20-yard dumpster rental", "Sales tax"]);
    expect(lines.every((l) => l.quantity === 1 && l.price_data.currency === "usd")).toBe(true);
    expect(lines.reduce((sum, l) => sum + l.price_data.unit_amount, 0)).toBe(68370);
  });

  it("leaves the tax line out when there is no tax", () => {
    expect(sessionParams({ ...input, taxCents: 0 }).line_items).toHaveLength(1);
  });

  it("leaves out an email Stripe would reject", () => {
    expect(sessionParams({ ...input, email: "not an email" })).not.toHaveProperty("customer_email");
    expect(sessionParams({ ...input, email: null })).not.toHaveProperty("customer_email");
  });
});

describe("what we read back from Stripe", () => {
  const paid: StripeSessionLike = {
    id: "cs_test_1",
    status: "complete",
    payment_status: "paid",
    url: null,
    amount_total: 68370,
    client_reference_id: ORDER_ID,
    metadata: { order_id: ORDER_ID },
    payment_intent: {
      id: "pi_1",
      latest_charge: { payment_method_details: { card: { brand: "visa", last4: "4242" } } },
    },
    customer_details: {
      name: "Pat Lee",
      email: "pat@example.com",
      address: { line1: "1 Main St", line2: "Unit 2", city: "Leesburg", state: "VA", postal_code: "20175" },
    },
  };

  it("maps a paid session", () => {
    expect(toCheckoutSession(paid)).toEqual({
      id: "cs_test_1",
      savedCard: null,
      status: "complete",
      paid: true,
      url: null,
      orderId: ORDER_ID,
      amountCents: 68370,
      paymentIntentId: "pi_1",
      card: { brand: "visa", last4: "4242" },
      billing: {
        name: "Pat Lee",
        email: "pat@example.com",
        address: "1 Main St, Unit 2",
        city: "Leesburg",
        state: "VA",
        zip: "20175",
      },
    });
  });

  it("maps an open session that has no payment yet", () => {
    const open = toCheckoutSession({
      ...paid,
      status: "open",
      payment_status: "unpaid",
      url: "https://checkout.stripe.com/c/pay/cs_test_1",
      payment_intent: null,
      customer_details: null,
    });
    expect(open).toMatchObject({ status: "open", paid: false, paymentIntentId: null, card: null, billing: null });
    expect(open.url).toBe("https://checkout.stripe.com/c/pay/cs_test_1");
  });

  it("does not treat a finished but unpaid session as paid", () => {
    expect(toCheckoutSession({ ...paid, payment_status: "unpaid" }).paid).toBe(false);
  });

  it("copes with a payment that was not expanded", () => {
    expect(toCheckoutSession({ ...paid, payment_intent: "pi_2" })).toMatchObject({ paymentIntentId: "pi_2", card: null });
  });

  it("falls back to the reference id, and to no order at all", () => {
    expect(toCheckoutSession({ ...paid, metadata: null }).orderId).toBe(ORDER_ID);
    expect(toCheckoutSession({ ...paid, metadata: null, client_reference_id: null }).orderId).toBeNull();
  });
});
