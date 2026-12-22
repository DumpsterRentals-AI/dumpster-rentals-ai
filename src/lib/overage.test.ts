import { describe, expect, it } from "vitest";
import {
  applyStripeEvent,
  chargeOverage,
  consentText,
  overageCents,
  overageTerms,
  startCheckout,
  type CardCharge,
  type CardChargeResult,
  type CheckoutSession,
  type NewSession,
  type OrderForPayment,
  type OverageDeps,
  type OverageRow,
  type OverageTerms,
  type PaymentRow,
  type SavedCardRow,
} from "../../supabase/functions/_shared/payments";
import {
  CARD_CONSENT,
  chargeParams,
  sessionParams,
  toChargeResult,
  toCheckoutSession,
  type StripeSessionLike,
} from "../../supabase/functions/_shared/stripe-map";
import { savedCardNotice } from "./payments";

const ORDER_ID = "0b6f3c1e-58a2-4d0f-9d3e-6a1f2b7c8d90";
const TOKEN = "7d1c2a94-3b5e-4f60-8a71-c2d3e4f5a6b7";
const REQUEST = "11111111-1111-4111-8111-111111111111";
const REQUEST_2 = "22222222-2222-4222-8222-222222222222";
const NOW = new Date("2026-12-22T12:00:00Z");

const terms: OverageTerms = { tonRate: 120, dayRate: 35, tonsIncluded: 2, daysIncluded: 7 };

const order: OrderForPayment = {
  id: ORDER_ID,
  order_number: "BLZ-0042",
  status: "received",
  zip_code: "20175",
  size_yards: 20,
  pricing_id: "price-20",
  total_est: 645,
  customer_email: "customer@example.com",
  checkout_token: TOKEN,
};

const savedCard = (over: Partial<SavedCardRow> = {}): SavedCardRow => ({
  order_id: ORDER_ID,
  customerId: "cus_1",
  paymentMethodId: "pm_1",
  terms,
  card_brand: "visa",
  card_last4: "4242",
  consent_text: consentText(terms),
  consented_at: "2026-12-20T10:00:00.000Z",
  ...over,
});

type Charge = (input: CardCharge) => Promise<CardChargeResult>;

/** A stand-in Stripe and database. The database refuses a second live charge for the same extras, like the real one. */
function world(start: { card?: SavedCardRow | null; charge?: Charge } = {}) {
  const cards = new Map<string, SavedCardRow>();
  if (start.card !== null) cards.set(ORDER_ID, start.card ?? savedCard());
  const overages: OverageRow[] = [];
  const payments: (PaymentRow & Record<string, unknown>)[] = [];
  const charges: CardCharge[] = [];
  const sessions = new Map<string, CheckoutSession>();
  const created: NewSession[] = [];
  const live = (r: OverageRow) => r.status !== "failed";

  const deps: OverageDeps = {
    now: () => NOW,
    store: {
      getOrder: async (id) => (id === ORDER_ID ? order : null),
      findOrderByNumber: async (n) => (n === order.order_number ? order : null),
      getPricing: async () => ({
        rows: [{ id: "price-20", sell_price: 645, tonRate: 120, dayRate: 35, tonsIncluded: 2, daysIncluded: 7 }],
        taxRate: 0,
      }),
      listPayments: async () => payments,
      findPaymentBySession: async (id) => payments.find((p) => p.processor_ref === id) ?? null,
      insertPayment: async (row) => void payments.push({ id: `pay-${payments.length + 1}`, ...row }),
      updatePayment: async (id, patch) => void Object.assign(payments.find((p) => p.id === id)!, patch),
      saveCard: async (row) => {
        if (!cards.has(row.order_id)) cards.set(row.order_id, row);
      },
      getSavedCard: async (id) => cards.get(id) ?? null,
      findOverageByRequest: async (id) => overages.find((o) => o.request_id === id) ?? null,
      listOverages: async (id) => overages.filter((o) => o.order_id === id),
      insertOverage: async (row) => {
        const clash = overages.some(
          (o) =>
            o.request_id === row.request_id ||
            (live(o) &&
              o.order_id === row.order_id &&
              o.extra_tons === row.extra_tons &&
              o.extra_days === row.extra_days &&
              o.repeat_seq === row.repeat_seq),
        );
        if (clash) return null;
        const saved: OverageRow = {
          id: `ovg-${overages.length + 1}`,
          order_id: row.order_id,
          request_id: row.request_id,
          extra_tons: row.extra_tons,
          extra_days: row.extra_days,
          amount: row.amount,
          repeat_seq: row.repeat_seq,
          status: "pending",
          processor_txn_id: null,
          failure_code: null,
          failure_message: null,
          created_at: NOW.toISOString(),
        };
        overages.push(saved);
        return saved;
      },
      updateOverage: async (id, patch) => void Object.assign(overages.find((o) => o.id === id)!, patch),
    },
    gateway: {
      createSession: async (input) => {
        created.push(input);
        return { id: "cs_test_new100000", url: "https://checkout.stripe.com/c/pay/cs_test_new100000" };
      },
      getSession: async (id) => sessions.get(id) ?? null,
      chargeSavedCard: async (input) => {
        charges.push(input);
        return start.charge ? start.charge(input) : { outcome: "charged", paymentIntentId: `pi_${charges.length}` };
      },
    },
  };
  return { deps, cards, overages, charges, sessions, created, payments };
}

const ask = (w: ReturnType<typeof world>, over: Record<string, unknown> = {}) =>
  chargeOverage({ requestId: REQUEST, orderNumber: "BLZ-0042", extraTons: 1.5, extraDays: 2, ...over }, w.deps);

describe("the agreement the customer sees", () => {
  it("takes the rates from the price row the order is charged from", () => {
    const pricing = {
      rows: [
        { id: "price-20", sell_price: 645, tonRate: 120, dayRate: 35, tonsIncluded: 2, daysIncluded: 7 },
        { id: "other", sell_price: 600, tonRate: 999, dayRate: 999 },
      ],
      taxRate: 0,
    };
    expect(overageTerms(order, pricing)).toEqual(terms);
  });

  it("is not offered when the price list gives no rate", () => {
    expect(overageTerms(order, { rows: [{ id: "price-20", sell_price: 645 }], taxRate: 0 })).toBeNull();
    expect(overageTerms(order, { rows: [{ id: "price-20", sell_price: 645, tonRate: 0, dayRate: null }], taxRate: 0 })).toBeNull();
    expect(overageTerms(order, { rows: [], taxRate: 0 })).toBeNull();
  });

  it("names both rates and what is included", () => {
    const text = consentText(terms);
    expect(text).toContain("$120 for each ton over the 2 included");
    expect(text).toContain("$35 for each day past the 7-day rental");
    expect(text).toContain("save this card");
    expect(text.length).toBeLessThan(1200);
  });

  it("only mentions a rate that exists", () => {
    const text = consentText({ ...terms, dayRate: null });
    expect(text).toContain("each ton");
    expect(text).not.toContain("each day");
  });

  it("says the same thing on the booking page", () => {
    const notice = savedCardNotice({
      tonnage_overage_rate: 120,
      tonnage_included: 2,
      rental_period_overage: 35,
      rental_period_days: 7,
    });
    expect(notice).toContain("$120.00 for each ton over the 2 included");
    expect(notice).toContain("$35.00 for each day past the 7-day rental");
    expect(savedCardNotice({ tonnage_overage_rate: null, rental_period_overage: null })).toBeNull();
  });
});

describe("saving the card at checkout", () => {
  const input: NewSession = {
    orderId: ORDER_ID,
    orderNumber: "BLZ-0042",
    sizeYards: 20,
    baseCents: 64500,
    taxCents: 0,
    email: "pat@example.com",
    successUrl: "https://leesburgdumpsters.com/order/payment?session_id={CHECKOUT_SESSION_ID}",
    cancelUrl: "https://leesburgdumpsters.com/order/payment",
    idempotencyKey: "k",
  };

  it("asks Stripe to keep the card and shows the agreement beside the Pay button", () => {
    const p = sessionParams({ ...input, overage: terms });
    expect(p.customer_creation).toBe("always");
    expect(p.payment_intent_data.setup_future_usage).toBe("off_session");
    expect(p.custom_text?.submit.message).toBe(consentText(terms));
    expect(p.metadata).toMatchObject({ card_consent: CARD_CONSENT, ton_rate: "120", day_rate: "35" });
  });

  it("does not keep the card when there is nothing to agree to", () => {
    const p = sessionParams(input);
    expect(p).not.toHaveProperty("customer_creation");
    expect(p).not.toHaveProperty("custom_text");
    expect(p.payment_intent_data).not.toHaveProperty("setup_future_usage");
  });

  it("passes the price list's rates to the payment page", async () => {
    const w = world({ card: null });
    const res = await startCheckout({ orderId: ORDER_ID, token: TOKEN, origin: "https://leesburgdumpsters.com" }, w.deps);
    expect(res.status).toBe(200);
    expect(w.created[0].overage).toEqual(terms);
  });

  const paid: StripeSessionLike = {
    id: "cs_test_1",
    status: "complete",
    payment_status: "paid",
    url: null,
    amount_total: 64500,
    client_reference_id: ORDER_ID,
    metadata: {
      order_id: ORDER_ID,
      card_consent: CARD_CONSENT,
      ton_rate: "120",
      day_rate: "35",
      tons_included: "2",
      days_included: "7",
    },
    customer: "cus_1",
    payment_intent: {
      id: "pi_1",
      setup_future_usage: "off_session",
      payment_method: "pm_1",
      latest_charge: { payment_method_details: { card: { brand: "visa", last4: "4242" } } },
    },
    customer_details: null,
  };

  it("reads the saved card and the agreed rates back from Stripe", () => {
    expect(toCheckoutSession(paid).savedCard).toEqual({ customerId: "cus_1", paymentMethodId: "pm_1", terms });
  });

  it("reads no saved card from a page that did not show the agreement", () => {
    expect(toCheckoutSession({ ...paid, metadata: { order_id: ORDER_ID } }).savedCard).toBeNull();
    expect(toCheckoutSession({ ...paid, customer: null }).savedCard).toBeNull();
    expect(
      toCheckoutSession({ ...paid, payment_intent: { id: "pi_1", payment_method: "pm_1", setup_future_usage: null } }).savedCard,
    ).toBeNull();
  });

  it("keeps the card, with the words agreed to, when the payment is recorded", async () => {
    const w = world({ card: null });
    w.sessions.set("cs_test_1", toCheckoutSession(paid));
    const res = await applyStripeEvent({ type: "checkout.session.completed", sessionId: "cs_test_1" }, w.deps);
    expect(res.body.handled).toBe(true);
    expect(w.payments[0]).toMatchObject({ status: "captured", amount: 645 });
    expect(w.cards.get(ORDER_ID)).toMatchObject({
      customerId: "cus_1",
      paymentMethodId: "pm_1",
      terms,
      card_last4: "4242",
      consent_text: consentText(terms),
      consented_at: NOW.toISOString(),
    });
  });

  it("records the payment even when the card can't be saved, and saves it on the next notice", async () => {
    const w = world({ card: null });
    w.sessions.set("cs_test_1", toCheckoutSession(paid));
    const save = w.deps.store.saveCard!;
    w.deps.store.saveCard = async () => {
      throw new Error("database down");
    };
    await expect(applyStripeEvent({ type: "checkout.session.completed", sessionId: "cs_test_1" }, w.deps)).rejects.toThrow();
    expect(w.payments[0]).toMatchObject({ status: "captured" });

    w.deps.store.saveCard = save;
    await applyStripeEvent({ type: "checkout.session.completed", sessionId: "cs_test_1" }, w.deps);
    expect(w.cards.has(ORDER_ID)).toBe(true);
    expect(w.payments).toHaveLength(1);
  });
});

describe("the amount of an extra charge", () => {
  it("is tons and days at the agreed rates", () => {
    expect(overageCents(terms, 1.5, 2)).toBe(25000);
    expect(overageCents(terms, 0.33, 0)).toBe(3960);
    expect(overageCents(terms, 0, 3)).toBe(10500);
  });

  it("can't be worked out for a rate that was not agreed", () => {
    expect(overageCents({ ...terms, dayRate: null }, 0, 1)).toBeNull();
    expect(overageCents({ ...terms, dayRate: null }, 1, 0)).toBe(12000);
  });
});

describe("chargeOverage", () => {
  it("charges the saved card the agreed amount and records it", async () => {
    const w = world();
    const res = await ask(w);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "charged", charged: true, amount: 250, orderNumber: "BLZ-0042" });
    expect(w.charges).toHaveLength(1);
    expect(w.charges[0]).toMatchObject({
      customerId: "cus_1",
      paymentMethodId: "pm_1",
      amountCents: 25000,
      receiptEmail: "customer@example.com",
      description: "Order BLZ-0042: 1.5 extra tons and 2 extra days",
      idempotencyKey: "overage-ovg-1",
    });
    expect(w.overages[0]).toMatchObject({ status: "captured", processor_txn_id: "pi_1", amount: 250 });
  });

  it("ignores an amount sent in the request", async () => {
    const w = world();
    const res = await ask(w, { amount: 1, amountCents: 1 });
    expect(res.body.amount).toBe(250);
    expect(w.charges[0].amountCents).toBe(25000);
  });

  it("shows the amount without charging on a dry run", async () => {
    const w = world();
    const res = await ask(w, { dryRun: true, requestId: undefined });
    expect(res.body).toMatchObject({ status: "preview", charged: false, amount: 250, card: { brand: "visa", last4: "4242" } });
    expect(w.charges).toHaveLength(0);
    expect(w.overages).toHaveLength(0);
  });

  it("does not charge twice when the same request is sent again", async () => {
    const w = world();
    await ask(w);
    const again = await ask(w);
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ status: "charged", repeated: true });
    expect(w.charges).toHaveLength(1);
    expect(w.overages).toHaveLength(1);
  });

  it("refuses a second charge for the same extras under a new request", async () => {
    const w = world();
    await ask(w);
    const second = await ask(w, { requestId: REQUEST_2 });
    expect(second.status).toBe(409);
    expect(second.body.code).toBe("duplicate");
    expect(w.charges).toHaveLength(1);
  });

  it("allows a second charge for the same extras only when asked for by name", async () => {
    const w = world();
    await ask(w);
    const second = await ask(w, { requestId: REQUEST_2, repeat: true });
    expect(second.status).toBe(200);
    expect(w.charges).toHaveLength(2);
    expect(w.charges[1].idempotencyKey).toBe("overage-ovg-2");
  });

  it("charges once when two different requests for the same extras arrive together", async () => {
    const w = world();
    const [a, b] = await Promise.all([ask(w), ask(w, { requestId: REQUEST_2 })]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(w.charges).toHaveLength(1);
  });

  it("refuses a request id that was used for a different charge", async () => {
    const w = world();
    await ask(w);
    const res = await ask(w, { extraTons: 3 });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("request-reused");
    expect(w.charges).toHaveLength(1);
  });

  it("reports a declined card, records why, and takes nothing", async () => {
    const w = world({
      charge: async () => ({ outcome: "declined", code: "insufficient_funds", message: "not enough funds", paymentIntentId: "pi_x" }),
    });
    const res = await ask(w);
    expect(res.status).toBe(402);
    expect(res.body).toMatchObject({ status: "declined", charged: false, declineCode: "insufficient_funds" });
    expect(String(res.body.error)).toContain("not enough funds");
    expect(w.overages[0]).toMatchObject({ status: "failed", failure_code: "insufficient_funds" });
  });

  it("does not try a declined request again, but a new request can", async () => {
    let declines = 1;
    const w = world({
      charge: async () =>
        declines-- > 0
          ? { outcome: "declined", code: "card_declined", message: "the bank refused the charge", paymentIntentId: null }
          : { outcome: "charged", paymentIntentId: "pi_ok" },
    });
    await ask(w);
    const same = await ask(w);
    expect(same.status).toBe(402);
    expect(w.charges).toHaveLength(1);

    const fresh = await ask(w, { requestId: REQUEST_2 });
    expect(fresh.status).toBe(200);
    expect(w.charges).toHaveLength(2);
    expect(w.charges[1].idempotencyKey).not.toBe(w.charges[0].idempotencyKey);
  });

  it("finishes with the same Stripe key when the first try's result was lost", async () => {
    let fail = true;
    const w = world({
      charge: async () => {
        if (fail) {
          fail = false;
          throw new Error("network");
        }
        return { outcome: "charged", paymentIntentId: "pi_1" };
      },
    });
    await expect(ask(w)).rejects.toThrow("network");
    expect(w.overages[0].status).toBe("pending");

    const again = await ask(w);
    expect(again.status).toBe(200);
    expect(w.charges.map((c) => c.idempotencyKey)).toEqual(["overage-ovg-1", "overage-ovg-1"]);
    expect(w.overages).toHaveLength(1);
  });

  it("will not retry an unfinished charge after Stripe has forgotten its key", async () => {
    const w = world({
      charge: async () => {
        throw new Error("network");
      },
    });
    await expect(ask(w)).rejects.toThrow();
    w.overages[0].created_at = new Date(NOW.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const res = await ask(w);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("check-stripe");
    expect(w.charges).toHaveLength(1);
  });

  it("refuses an order with no saved card", async () => {
    const w = world({ card: null });
    const res = await ask(w);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("no-card");
    expect(w.charges).toHaveLength(0);
  });

  it("refuses a kind of charge the customer did not agree to", async () => {
    const w = world({ card: savedCard({ terms: { ...terms, dayRate: null } }) });
    const res = await ask(w);
    expect(res.body.code).toBe("not-agreed");
    expect(w.charges).toHaveLength(0);
  });

  it("refuses a charge over the limit", async () => {
    const w = world();
    const res = await ask(w, { extraTons: 13, extraDays: 0 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("too-much");
    const raised = await chargeOverage(
      { requestId: REQUEST, orderId: ORDER_ID, extraTons: 13 },
      { ...w.deps, maxChargeCents: 200_000 },
    );
    expect(raised.status).toBe(200);
  });

  it("refuses bad input before touching the card", async () => {
    const w = world();
    for (const bad of [
      { requestId: "nope" },
      { extraTons: -1 },
      { extraTons: "2" },
      { extraTons: 1.234 },
      { extraDays: 1.5 },
      { extraTons: 0, extraDays: 0 },
      { extraTons: 51 },
      { orderNumber: "NOPE-1" },
      { orderNumber: undefined },
    ]) {
      const res = await ask(w, bad);
      expect([400, 404]).toContain(res.status);
    }
    expect(w.charges).toHaveLength(0);
    expect(w.overages).toHaveLength(0);
  });

  it("stays off when the pieces it needs are missing", async () => {
    const w = world();
    delete w.deps.gateway.chargeSavedCard;
    expect((await ask(w)).status).toBe(503);
  });
});

describe("charging a saved card with Stripe", () => {
  it("asks for an off-session card payment with a receipt", () => {
    const p = chargeParams({
      customerId: "cus_1",
      paymentMethodId: "pm_1",
      amountCents: 25000,
      description: "Order BLZ-0042: 1 extra ton",
      receiptEmail: "pat@example.com",
      metadata: { order_id: ORDER_ID },
    });
    expect(p).toMatchObject({
      amount: 25000,
      currency: "usd",
      customer: "cus_1",
      payment_method: "pm_1",
      off_session: true,
      confirm: true,
      receipt_email: "pat@example.com",
    });
    expect(chargeParams({ ...p, customerId: "c", paymentMethodId: "p", amountCents: 1, receiptEmail: "bad" })).not.toHaveProperty(
      "receipt_email",
    );
  });

  it("reads a charge, a decline and a bank that wants the customer", () => {
    expect(toChargeResult({ id: "pi_1", status: "succeeded" })).toEqual({ outcome: "charged", paymentIntentId: "pi_1" });
    expect(toChargeResult({ id: "pi_1", status: "processing" }).outcome).toBe("processing");
    expect(
      toChargeResult({ id: "pi_1", status: "requires_payment_method", last_payment_error: { code: "card_declined", decline_code: "insufficient_funds" } }),
    ).toEqual({ outcome: "declined", code: "insufficient_funds", message: "not enough funds", paymentIntentId: "pi_1" });
    expect(toChargeResult({ id: "pi_1", status: "requires_action" })).toMatchObject({
      outcome: "declined",
      code: "authentication_required",
    });
  });
});
