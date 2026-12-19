import { describe, it, expect } from "vitest";
import { getSize } from "@/lib/dumpster-sizes";
import {
  CATALOG,
  QUICK_ITEMS,
  addItems,
  catalogItem,
  itemLabel,
  itemTotals,
  itemsEstimate,
  makeItem,
  packHeight,
  parseItems,
  sticksOut,
  tvDims,
} from "./items";

describe("catalogue", () => {
  it("has unique ids and a catalogue entry for every quick button", () => {
    expect(new Set(CATALOG.map((c) => c.id)).size).toBe(CATALOG.length);
    for (const id of QUICK_ITEMS) expect(catalogItem(id), id).toBeDefined();
  });
});

describe("parseItems", () => {
  it("reads counts, number words and plurals", () => {
    const { items, unknownWords } = parseItems("3 lawn chairs, a couch and two mattresses");
    expect(items.map(itemLabel)).toEqual(["3 × Lawn chair", "Couch", "2 × Mattress"]);
    expect(unknownWords).toBe(0);
    expect(items[1].dims).toEqual([84, 36, 34]);
    expect(items[1].source).toBe("Typical size");
  });

  it("prefers the longest matching name", () => {
    expect(parseItems("coffee table").items[0].name).toBe("Coffee table");
    expect(parseItems("tv stand").items[0].name).toBe("TV stand");
    expect(parseItems("box spring").items[0].name).toBe("Box spring");
  });

  it("sizes a TV from its screen diagonal", () => {
    const tv = parseItems("a 70 inch TV").items[0];
    expect(tv.name).toBe("70 inch TV");
    expect(tv.dims).toEqual(tvDims(70));
    expect(tv.dims).toEqual([61, 3, 34]);
    expect(tv.pounds).toBe(51);
    expect(tv.source).toBe("From the screen size");
  });

  it("scales for size words", () => {
    const small = parseItems("small dresser").items[0];
    expect(small.name).toBe("Small dresser");
    expect(small.dims).toEqual([48, 16, 27]);
    expect(small.pounds).toBe(96);
    expect(parseItems("king mattress").items[0].name).toBe("Large mattress");
  });

  it("uses the customer's own dimensions", () => {
    const desk = parseItems("desk 72 x 36 x 30").items[0];
    expect(desk.dims).toEqual([72, 36, 30]);
    expect(desk.source).toBe("Your size");
  });

  it("guesses a box for things it does not know and counts the unknown words", () => {
    const { items, unknownWords } = parseItems("2 kayaks");
    expect(items[0]).toMatchObject({ name: "Kayaks", quantity: 2, kind: "box", dims: [36, 24, 24] });
    expect(items[0].source).toBe("Our guess: check the size");
    expect(unknownWords).toBe(2);
    expect(parseItems("IKEA Kivik couch").unknownWords).toBe(2);
  });

  it("handles empty input and caps a long list at 12 lines", () => {
    expect(parseItems("   ").items).toEqual([]);
    expect(parseItems(Array(20).fill("chair").join(", ")).items).toHaveLength(12);
  });
});

describe("addItems", () => {
  it("adds to the count when the same piece is listed again", () => {
    const first = parseItems("couch").items;
    const merged = addItems(addItems([], first), parseItems("2 couches, a desk").items);
    expect(merged.map(itemLabel)).toEqual(["3 × Couch", "Desk"]);
    expect(first[0].quantity).toBe(1);
  });
});

describe("makeItem", () => {
  it("forces numbers into a safe range", () => {
    const item = makeItem("Thing", 500, [0, 9999, Number.NaN], -5, "spaceship", "AI estimate");
    expect(item).toMatchObject({ quantity: 99, dims: [1, 240, 1], pounds: 1, kind: "box" });
  });
});

describe("packing", () => {
  it("lays a mattress flat and keeps a couch upright", () => {
    const ten = getSize(10);
    expect(packHeight(parseItems("mattress").items, ten)).toBeCloseTo(11 / 12, 2);
    expect(packHeight(parseItems("couch").items, ten)).toBeCloseTo(34 / 12, 2);
  });

  it("stacks pieces once the floor is full", () => {
    const ten = getSize(10);
    const one = packHeight(parseItems("mattress").items, ten);
    const three = packHeight(parseItems("3 mattresses").items, ten);
    expect(three).toBeGreaterThan(one);
  });

  it("knows when a tall piece sticks out the top of a low dumpster", () => {
    const fridge = parseItems("fridge").items;
    // A fridge is laid down: 32 in deep is under the 3.5 ft rim of a 10 yard.
    expect(sticksOut(fridge, getSize(10))).toBe(false);
    const hotTub = parseItems("hot tub").items;
    // 84 x 84 in footprint cannot lie flat in a 7 ft wide dumpster without standing 3 ft tall: fits a 10 yard.
    expect(sticksOut(hotTub, getSize(10))).toBe(false);
    const pianos = parseItems("9 pianos").items;
    expect(sticksOut(pianos, getSize(10))).toBe(true);
    expect(sticksOut(pianos, getSize(40))).toBe(false);
    expect(sticksOut([], getSize(10))).toBe(false);
  });
});

describe("itemsEstimate", () => {
  it("totals volume and weight with 10% packing allowance", () => {
    const list = parseItems("couch, 2 mattresses").items;
    const totals = itemTotals(list);
    expect(totals.pieces).toBe(3);
    expect(totals.cubicFeet).toBeCloseTo((84 * 36 * 34 + 2 * 80 * 60 * 11) / 1728, 3);
    expect(totals.pounds).toBe(380);
    const e = itemsEstimate(list);
    expect(e.volume).toBeCloseTo((totals.cubicFeet / 27) * 1.1, 5);
    expect(e.tons).toBeCloseTo(0.19, 5);
    expect(e.heavy).toBe(false);
    // By volume this is a 10 yard load, but a 7 ft couch and a 5 ft wide mattress
    // do not fit side by side on its floor, so the mattresses would ride above the rim.
    expect(e.minYards).toBe(15);
    expect(itemsEstimate(parseItems("couch").items).minYards).toBe(10);
  });

  it("raises the minimum size when bulky pieces would stick out", () => {
    const e = itemsEstimate(parseItems("9 pianos").items);
    expect(e.minYards).toBeGreaterThan(10);
  });

  it("returns an empty estimate for an empty list", () => {
    expect(itemsEstimate([])).toMatchObject({ volume: 0, tons: 0, minYards: 0 });
  });
});
