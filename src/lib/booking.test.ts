import { describe, it, expect } from "vitest";
import { buildOrderNotes, computePricing, formatCurrency, newCheckoutToken, tokenColumnMissing } from "./booking";

describe("computePricing", () => {
  it("adds tax on top of the base price", () => {
    const r = computePricing(500, 0.06);
    expect(r.basePrice).toBe(500);
    expect(r.taxAmount).toBe(30);
    expect(r.total).toBe(530);
  });

  it("returns the base price when the tax rate is zero", () => {
    const r = computePricing(645, 0);
    expect(r.taxAmount).toBe(0);
    expect(r.total).toBe(645);
  });

  it("rounds tax and total to two decimals", () => {
    const r = computePricing(349.99, 0.0825);
    expect(r.taxAmount).toBe(28.87);
    expect(r.total).toBe(378.86);
  });

  it("clamps invalid/negative input to zero", () => {
    const r = computePricing(-100, Number.NaN);
    expect(r).toEqual({ basePrice: 0, taxRate: 0, taxAmount: 0, total: 0 });
  });
});

describe("formatCurrency", () => {
  it("formats whole-dollar USD without cents", () => {
    expect(formatCurrency(645)).toBe("$645");
    expect(formatCurrency(0)).toBe("$0");
  });
});

describe("buildOrderNotes", () => {
  it("returns the customer's own notes untouched when nothing else is set", () => {
    expect(buildOrderNotes({ placementNotes: "  Left side of the driveway  " })).toBe(
      "Left side of the driveway",
    );
    expect(buildOrderNotes({})).toBe("");
  });

  it("adds the booking answers under the placement notes", () => {
    const notes = buildOrderNotes({
      placementNotes: "Left side",
      customerType: "Contractor",
      keepDays: 14,
      includedDays: 10,
      deadline: "Contractor starts that day",
      loadSummary: "Kitchen remodel, about 11 cubic yards, 1.8 tons",
      flaggedItems: ["Mattress or box spring", "Tires (not allowed)"],
      spotConfirmedClear: true,
    });
    expect(notes.split("\n")).toEqual([
      "Left side",
      "",
      "Booking details:",
      "- Customer type: Contractor",
      "- Expects to keep it: about 14 days (price includes 10; confirm extra days)",
      "- Deadline: Contractor starts that day",
      "- Load estimate: Kitchen remodel, about 11 cubic yards, 1.8 tons",
      "- Customer flagged: Mattress or box spring; Tires (not allowed)",
      "- Customer confirmed the spot will be clear and reachable",
    ]);
  });

  it("does not flag extra days when the rental period covers it", () => {
    expect(buildOrderNotes({ keepDays: 7, includedDays: 10 })).toBe(
      "Booking details:\n- Expects to keep it: about 7 days",
    );
  });
});

describe("the secret saved with an order", () => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  it("is a fresh random id each time", () => {
    const a = newCheckoutToken();
    const b = newCheckoutToken();
    expect(a).toMatch(UUID);
    expect(b).toMatch(UUID);
    expect(a).not.toBe(b);
  });

  it("is still made on a browser without randomUUID", () => {
    const real = globalThis.crypto;
    const original = Object.getOwnPropertyDescriptor(globalThis, "crypto");
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: { getRandomValues: (b: Uint8Array) => real.getRandomValues(b) },
    });
    try {
      expect(newCheckoutToken()).toMatch(UUID);
    } finally {
      if (original) Object.defineProperty(globalThis, "crypto", original);
    }
  });

  it("is skipped only when the database says it has no column for it", () => {
    expect(
      tokenColumnMissing({
        code: "PGRST204",
        message: "Could not find the 'checkout_token' column of 'orders' in the schema cache",
      }),
    ).toBe(true);
    expect(tokenColumnMissing({ code: "42703", message: 'column "checkout_token" of relation "orders" does not exist' })).toBe(true);
    // Some other column, some other refusal, or no error at all: the order must not be retried without its secret.
    expect(tokenColumnMissing({ code: "PGRST204", message: "Could not find the 'nope' column of 'orders' in the schema cache" })).toBe(false);
    expect(tokenColumnMissing({ code: "42501", message: "permission denied for table orders (checkout_token)" })).toBe(false);
    expect(tokenColumnMissing(null)).toBe(false);
  });
});
