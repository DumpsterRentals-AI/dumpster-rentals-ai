import { describe, expect, it, vi } from "vitest";
import {
  applyStripeEvent,
  confirmPayment,
  priceOrder,
  startCheckout,
  toCents,
  type CheckoutSession,
  type Deps,
  type NewSession,
  type OrderForPayment,
  type PaymentInsert,
  type PaymentPatch,
  type PaymentRow,
  type Pricing,
} from "../../supabase/functions/_shared/payments";
import { allowedOrigin } from "../../supabase/functions/_shared/site-origins";

const ORDER_ID = "0b6f3c1e-58a2-4d0f-9d3e-6a1f2b7c8d90";
/** The secret the browser sent with the order. */
const TOKEN = "7d1c2a94-3b5e-4f60-8a71-c2d3e4f5a6b7";
const SITE = "https://leesburgdumpsters.com";

const order = (over: Partial<OrderForPayment> = {}): OrderForPayment => ({
  id: ORDER_ID,
  order_number: "BLZ-0042",
  status: "received",
  zip_code: "20175",
  size_yards: 20,
  pricing_id: "price-20",
  total_est: 645,
  customer_email: "customer@example.com",
  checkout_token: TOKEN,
  ...over,
});

const pricing = (over: Partial<Pricing> = {}): Pricing => ({
  rows: [
    { id: "price-20", sell_price: 645 },
    { id: "price-20-heavy", sell_price: 700 },
  ],
  taxRate: 0,
  ...over,
});

const session = (over: Partial<CheckoutSession> = {}): CheckoutSession => ({
  id: "cs_test_a1b2c3d4e5",
  status: "open",
  paid: false,
  url: "https://checkout.stripe.com/c/pay/cs_test_a1b2c3d4e5",
  orderId: ORDER_ID,
  amountCents: 64500,
  paymentIntentId: null,
  card: null,
  billing: null,
  ...over,
});

const paidSession = (over: Partial<CheckoutSession> = {}) =>
  session({
    status: "complete",
    paid: true,
    url: null,
    paymentIntentId: "pi_123",
    card: { brand: "visa", last4: "4242" },
    billing: { name: "Pat Lee", email: "pat@example.com", address: "1 Main St", city: "Leesburg", state: "VA", zip: "20175" },
    ...over,
  });

/** A stand-in database and Stripe that remember what was asked of them. */
function world(start: { order?: OrderForPayment | null; pricing?: Pricing; payments?: PaymentRow[]; sessions?: CheckoutSession[] } = {}) {
  const payments: (PaymentRow & Partial<PaymentInsert>)[] = [...(start.payments ?? [])];
  const sessions = new Map((start.sessions ?? []).map((s) => [s.id, s]));
  const created: NewSession[] = [];
  const theOrder = start.order === undefined ? order() : start.order;

  const deps: Deps = {
    now: () => new Date("2026-12-19T15:00:00Z"),
    log: vi.fn(),
    store: {
      getOrder: async (id) => (theOrder && theOrder.id === id ? theOrder : null),
      getPricing: async () => start.pricing ?? pricing(),
      listPayments: async () => payments.map(({ id, status, processor_ref }) => ({ id, status, processor_ref })),
      findPaymentBySession: async (sessionId) => payments.find((p) => p.processor_ref === sessionId) ?? null,
      insertPayment: async (row: PaymentInsert) => {
        payments.push({ id: `pay-${payments.length + 1}`, ...row });
      },
      updatePayment: async (id: string, patch: PaymentPatch) => {
        Object.assign(payments.find((p) => p.id === id)!, patch);
      },
    },
    gateway: {
      createSession: async (input) => {
        created.push(input);
        const made = session({ id: `cs_test_new${created.length}00000`, amountCents: input.baseCents + input.taxCents });
        sessions.set(made.id, made);
        return { id: made.id, url: made.url };
      },
      getSession: async (id) => sessions.get(id) ?? null,
    },
  };
  return { deps, payments, created, sessions };
}

describe("money", () => {
  it("turns dollars into whole cents", () => {
    expect(toCents(645)).toBe(64500);
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });
});

describe("priceOrder", () => {
  it("charges the order's own price row", () => {
    expect(priceOrder(order(), pricing())).toEqual({ baseCents: 64500, taxCents: 0, totalCents: 64500 });
  });

  it("adds the ZIP's tax the way the booking page does", () => {
    const taxed = pricing({ taxRate: 0.06 });
    expect(priceOrder(order({ total_est: 683.7 }), taxed)).toEqual({ baseCents: 64500, taxCents: 3870, totalCents: 68370 });
  });

  it("falls back to the lowest active price when the order's row is gone", () => {
    expect(priceOrder(order({ pricing_id: "retired" }), pricing())).toEqual({ baseCents: 64500, taxCents: 0, totalCents: 64500 });
  });

  it("refuses when the saved total is not the price list's total", () => {
    expect(priceOrder(order({ total_est: 1 }), pricing())).toBe("price-changed");
    expect(priceOrder(order({ total_est: 645 }), pricing({ rows: [{ id: "price-20", sell_price: 660 }] }))).toBe("price-changed");
  });

  it("refuses when there is no usable price", () => {
    expect(priceOrder(order(), pricing({ rows: [] }))).toBe("no-price");
    expect(priceOrder(order({ total_est: 0 }), pricing({ rows: [{ id: "price-20", sell_price: 0 }] }))).toBe("no-price");
  });
});

describe("allowedOrigin", () => {
  it("accepts the site's own addresses, with or without www", () => {
    expect(allowedOrigin("https://leesburgdumpsters.com")).toBe("https://leesburgdumpsters.com");
    expect(allowedOrigin("https://www.leesburgdumpsters.com/book")).toBe("https://www.leesburgdumpsters.com");
    expect(allowedOrigin("https://dumpsterrentalsai.vercel.app")).toBe("https://dumpsterrentalsai.vercel.app");
    expect(allowedOrigin("https://www.dumpsterrentals.ai")).toBe("https://www.dumpsterrentals.ai");
    expect(allowedOrigin("https://dumpsterrentals.ai")).toBe("https://dumpsterrentals.ai");
  });

  it("follows the Vercel team's current name, not its old one", () => {
    expect(allowedOrigin("https://dumpsterrentalsai-waste-ent.vercel.app")).toBe(
      "https://dumpsterrentalsai-waste-ent.vercel.app",
    );
    expect(allowedOrigin("https://dumpsterrentalsai-git-main-waste-ent.vercel.app")).toBe(
      "https://dumpsterrentalsai-git-main-waste-ent.vercel.app",
    );
    // The old team name's addresses no longer belong to this project.
    expect(allowedOrigin("https://dumpsterrentalsai-wasteenterprises.vercel.app")).toBeNull();
    expect(allowedOrigin("https://dumpsterrentalsai-git-main-wasteenterprises.vercel.app")).toBeNull();
  });

  it("accepts a developer's own machine over http", () => {
    expect(allowedOrigin("http://localhost:8080")).toBe("http://localhost:8080");
    expect(allowedOrigin("http://127.0.0.1:8080")).toBe("http://127.0.0.1:8080");
  });

  it("refuses other websites and look-alikes", () => {
    expect(allowedOrigin("https://example.com")).toBeNull();
    expect(allowedOrigin("https://leesburgdumpsters.com.example.com")).toBeNull();
    expect(allowedOrigin("https://evil-leesburgdumpsters.com")).toBeNull();
    expect(allowedOrigin("http://leesburgdumpsters.com")).toBeNull();
    expect(allowedOrigin("https://user:pw@leesburgdumpsters.com")).toBeNull();
    expect(allowedOrigin("javascript:alert(1)")).toBeNull();
    expect(allowedOrigin(undefined)).toBeNull();
  });

  it("accepts addresses added in the secret", () => {
    const extra = "newcitydumpsters.com, https://preview.example.dev";
    expect(allowedOrigin("https://newcitydumpsters.com", extra)).toBe("https://newcitydumpsters.com");
    expect(allowedOrigin("https://preview.example.dev", extra)).toBe("https://preview.example.dev");
    expect(allowedOrigin("https://other.example.dev", extra)).toBeNull();
  });
});

describe("startCheckout", () => {
  const ask = (deps: Deps, body: Record<string, unknown> = { orderId: ORDER_ID, token: TOKEN, origin: SITE }) =>
    startCheckout(body, deps);

  it("opens a payment page for the price list's amount and notes it as pending", async () => {
    const w = world();
    const res = await ask(w.deps);

    expect(res.status).toBe(200);
    expect(res.body.url).toMatch(/^https:\/\/checkout\.stripe\.com\//);
    expect(w.created).toHaveLength(1);
    expect(w.created[0]).toMatchObject({
      orderId: ORDER_ID,
      orderNumber: "BLZ-0042",
      sizeYards: 20,
      baseCents: 64500,
      taxCents: 0,
      email: "customer@example.com",
      successUrl: `${SITE}/order/payment?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${SITE}/order/payment?order=${ORDER_ID}&cancelled=1`,
    });
    expect(w.payments).toEqual([
      expect.objectContaining({ order_id: ORDER_ID, amount: 645, status: "pending", processor_ref: "cs_test_new100000" }),
    ]);
  });

  it("never charges the total the browser saved", async () => {
    const w = world({ order: order({ total_est: 5 }) });
    const res = await ask(w.deps);
    expect(res).toMatchObject({ status: 409, body: { code: "price-changed" } });
    expect(w.created).toHaveLength(0);
    expect(w.payments).toHaveLength(0);
  });

  it("refuses a bad order id, an unknown order and a cancelled order", async () => {
    expect(await ask(world().deps, { orderId: "1 or 1=1", token: TOKEN, origin: SITE })).toMatchObject({ status: 400 });
    expect(await ask(world({ order: null }).deps)).toMatchObject({ status: 404, body: { code: "no-order" } });
    expect(await ask(world({ order: order({ status: "cancelled" }) }).deps)).toMatchObject({ status: 409, body: { code: "cancelled" } });
  });

  it("refuses to send the customer back to another website", async () => {
    const w = world();
    expect(await ask(w.deps, { orderId: ORDER_ID, token: TOKEN, origin: "https://example.com" })).toMatchObject({
      status: 400,
      body: { code: "bad-origin" },
    });
    expect(w.created).toHaveLength(0);
  });

  it("opens nothing for someone who only knows the order id", async () => {
    const w = world();
    const stranger = "11111111-2222-4333-8444-555555555555";

    expect(await ask(w.deps, { orderId: ORDER_ID, origin: SITE })).toMatchObject({ status: 400, body: { code: "bad-request" } });
    expect(await ask(w.deps, { orderId: ORDER_ID, token: "guess", origin: SITE })).toMatchObject({ status: 400 });

    // A wrong token gets the very same answer as an order that does not exist.
    const wrong = await ask(w.deps, { orderId: ORDER_ID, token: stranger, origin: SITE });
    const missing = await ask(world({ order: null }).deps, { orderId: ORDER_ID, token: stranger, origin: SITE });
    expect(wrong).toEqual(missing);
    expect(wrong).toMatchObject({ status: 404, body: { code: "no-order" } });

    expect(w.created).toHaveLength(0);
    expect(w.payments).toHaveLength(0);
  });

  it("cannot be opened at all for an order saved without a token", async () => {
    const w = world({ order: order({ checkout_token: null }) });
    expect(await ask(w.deps)).toMatchObject({ status: 404, body: { code: "no-order" } });
    expect(w.created).toHaveLength(0);
  });

  it("accepts the token however its letters are cased", async () => {
    const w = world();
    expect(await ask(w.deps, { orderId: ORDER_ID, token: TOKEN.toUpperCase(), origin: SITE })).toMatchObject({ status: 200 });
  });

  it("does not take a second payment for a paid order", async () => {
    const w = world({ payments: [{ id: "pay-1", status: "captured", processor_ref: "cs_test_old0000000" }] });
    expect(await ask(w.deps)).toMatchObject({ status: 409, body: { code: "paid" } });
    expect(w.created).toHaveLength(0);
  });

  it("reuses a payment page that is still open", async () => {
    const open = session({ id: "cs_test_open000000", url: "https://checkout.stripe.com/c/pay/open" });
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: open.id }], sessions: [open] });
    expect(await ask(w.deps)).toEqual({ status: 200, body: { url: "https://checkout.stripe.com/c/pay/open" } });
    expect(w.created).toHaveLength(0);
  });

  it("opens a new page when the old one timed out", async () => {
    const old = session({ id: "cs_test_old0000000", status: "expired", url: null });
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: old.id }], sessions: [old] });
    const res = await ask(w.deps);
    expect(res.status).toBe(200);
    expect(w.payments[0].status).toBe("failed");
    expect(w.created).toHaveLength(1);
    expect(w.payments).toHaveLength(2);
  });

  it("notices a payment that went through but was never recorded", async () => {
    const paid = paidSession({ id: "cs_test_paid000000" });
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: paid.id }], sessions: [paid] });
    expect(await ask(w.deps)).toMatchObject({ status: 409, body: { code: "paid" } });
    expect(w.payments[0]).toMatchObject({ status: "captured", card_last4: "4242" });
    expect(w.created).toHaveLength(0);
  });

  it("gives a double click the same payment page", async () => {
    const first = world();
    const second = world();
    await ask(first.deps);
    await ask(second.deps);
    expect(first.created[0].idempotencyKey).toBe(second.created[0].idempotencyKey);

    const retry = world({ payments: [{ id: "pay-1", status: "failed", processor_ref: "cs_test_old0000000" }] });
    await ask(retry.deps);
    expect(retry.created[0].idempotencyKey).not.toBe(first.created[0].idempotencyKey);
  });

  it("gives two of the site's addresses the same payment page, not one each", async () => {
    const apex = world();
    const www = world();
    const otherCity = world();
    await ask(apex.deps, { orderId: ORDER_ID, token: TOKEN, origin: "https://leesburgdumpsters.com" });
    await ask(www.deps, { orderId: ORDER_ID, token: TOKEN, origin: "https://www.leesburgdumpsters.com" });
    await ask(otherCity.deps, { orderId: ORDER_ID, token: TOKEN, origin: "https://restondumpsterrental.com" });

    const key = apex.created[0].idempotencyKey;
    expect(www.created[0].idempotencyKey).toBe(key);
    expect(otherCity.created[0].idempotencyKey).toBe(key);
    expect(key).not.toMatch(/leesburg|reston|www/);
  });

  it("says so when the payment page does not open", async () => {
    const w = world();
    w.deps.gateway.createSession = async () => ({ id: "cs_test_nourl00000", url: null });
    expect(await ask(w.deps)).toMatchObject({ status: 502, body: { code: "no-page" } });
    expect(w.payments).toHaveLength(0);
  });
});

describe("confirmPayment", () => {
  it("reports a paid order and saves the card details", async () => {
    const paid = paidSession();
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: paid.id }], sessions: [paid] });
    const res = await confirmPayment({ sessionId: paid.id }, w.deps);

    expect(res).toEqual({
      status: 200,
      body: { status: "paid", orderId: ORDER_ID, orderNumber: "BLZ-0042", total: 645, card: { brand: "visa", last4: "4242" } },
    });
    expect(w.payments[0]).toMatchObject({
      status: "captured",
      processor_txn_id: "pi_123",
      card_brand: "visa",
      card_last4: "4242",
      billing_name: "Pat Lee",
      billing_zip: "20175",
      captured_at: "2026-12-19T15:00:00.000Z",
    });
  });

  it("records the payment even when the pending row is missing", async () => {
    const paid = paidSession();
    const w = world({ sessions: [paid] });
    await confirmPayment({ sessionId: paid.id }, w.deps);
    expect(w.payments).toEqual([
      expect.objectContaining({ order_id: ORDER_ID, amount: 645, processor_ref: paid.id, status: "captured" }),
    ]);
  });

  it("still tells the customer they paid when the database write fails", async () => {
    const paid = paidSession();
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: paid.id }], sessions: [paid] });
    w.deps.store.updatePayment = async () => {
      throw new Error("check constraint");
    };
    const res = await confirmPayment({ sessionId: paid.id }, w.deps);
    expect(res.body.status).toBe("paid");
    expect(w.deps.log).toHaveBeenCalledTimes(1);
  });

  it("reports a page the customer left without paying", async () => {
    const open = session();
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: open.id }], sessions: [open] });
    expect(await confirmPayment({ sessionId: open.id }, w.deps)).toMatchObject({ status: 200, body: { status: "open", orderId: ORDER_ID } });
    expect(w.payments[0].status).toBe("pending");
  });

  it("reports a page that timed out", async () => {
    const old = session({ status: "expired", url: null });
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: old.id }], sessions: [old] });
    expect(await confirmPayment({ sessionId: old.id }, w.deps)).toMatchObject({ body: { status: "expired" } });
    expect(w.payments[0].status).toBe("failed");
  });

  it("refuses a made-up reference and a payment that is not for an order here", async () => {
    const w = world({ sessions: [paidSession({ id: "cs_test_foreign000", orderId: null })] });
    expect(await confirmPayment({ sessionId: "nope" }, w.deps)).toMatchObject({ status: 400 });
    expect(await confirmPayment({ sessionId: "cs_test_unknown000" }, w.deps)).toMatchObject({ status: 404 });
    expect(await confirmPayment({ sessionId: "cs_test_foreign000" }, w.deps)).toMatchObject({ status: 404 });
  });
});

describe("applyStripeEvent", () => {
  it("records a completed payment", async () => {
    const paid = paidSession();
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: paid.id }], sessions: [paid] });
    const res = await applyStripeEvent({ type: "checkout.session.completed", sessionId: paid.id }, w.deps);
    expect(res).toEqual({ status: 200, body: { received: true, handled: true } });
    expect(w.payments[0]).toMatchObject({ status: "captured", card_last4: "4242" });
  });

  it("marks a timed-out page as failed", async () => {
    const old = session({ status: "expired", url: null });
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: old.id }], sessions: [old] });
    await applyStripeEvent({ type: "checkout.session.expired", sessionId: old.id }, w.deps);
    expect(w.payments[0].status).toBe("failed");
  });

  it("never turns a collected payment back into a failed one", async () => {
    const old = session({ status: "expired", url: null });
    const w = world({ payments: [{ id: "pay-1", status: "captured", processor_ref: old.id }], sessions: [old] });
    await applyStripeEvent({ type: "checkout.session.expired", sessionId: old.id }, w.deps);
    expect(w.payments[0].status).toBe("captured");
  });

  it("ignores other notices and payments that are not for an order here", async () => {
    const w = world({ sessions: [paidSession({ id: "cs_test_foreign000", orderId: null })] });
    expect(await applyStripeEvent({ type: "customer.created", sessionId: null }, w.deps)).toMatchObject({ body: { handled: false } });
    expect(await applyStripeEvent({ type: "checkout.session.completed", sessionId: "cs_test_foreign000" }, w.deps)).toMatchObject({ body: { handled: false } });
    expect(w.payments).toHaveLength(0);
  });

  it("passes a database failure on, so Stripe sends the notice again", async () => {
    const paid = paidSession();
    const w = world({ payments: [{ id: "pay-1", status: "pending", processor_ref: paid.id }], sessions: [paid] });
    w.deps.store.updatePayment = async () => {
      throw new Error("database down");
    };
    await expect(applyStripeEvent({ type: "checkout.session.completed", sessionId: paid.id }, w.deps)).rejects.toThrow("database down");
  });
});
