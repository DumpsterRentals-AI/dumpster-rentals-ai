import { describe, expect, it } from "vitest";
import { HELPER_SIZES, SIZES, getSize } from "./dumpster-sizes";
import { pickSize } from "./size-helper/projects";

describe("size list", () => {
  it("lists the sizes from smallest to largest, the 12 yard among them", () => {
    expect(SIZES.map((s) => s.yd)).toEqual([10, 12, 15, 20, 30, 40]);
    expect(getSize(12)).toMatchObject({ length: 14, width: 7.5, height: 4, typicalTons: "1–2" });
  });

  it("falls back to the 20 yard for a size it does not know", () => {
    expect(getSize(17).yd).toBe(20);
  });

  it("holds more pickup loads and bags the bigger the dumpster", () => {
    const loads = SIZES.map((s) => s.pickupLoads);
    const bags = SIZES.map((s) => Number.parseInt(s.bags, 10));
    expect(loads).toEqual([...loads].sort((a, b) => a - b));
    expect(bags).toEqual([...bags].sort((a, b) => a - b));
  });
});

describe("sizes the size helper picks from", () => {
  it("leaves the 12 yard out while it has no prices", () => {
    expect(HELPER_SIZES.map((s) => s.yd)).toEqual([10, 15, 20, 30, 40]);
  });

  it("sends a load that would fit a 12 yard to the 15 yard", () => {
    // 10 cubic yards plus headroom is more than a 10 yard holds and less than a 12 yard does.
    expect(pickSize(10, 1).size.yd).toBe(15);
  });
});
