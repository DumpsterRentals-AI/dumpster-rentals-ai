import { describe, it, expect } from "vitest";
import { computePricing, formatCurrency } from "./booking";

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
