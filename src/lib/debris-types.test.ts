import { describe, expect, it } from "vitest";
import { WASTE_TYPE_NAMES, WASTE_TYPE_TO_DB, currentWasteTypes, mapWasteTypesToDb } from "@/lib/debris-types";

describe("waste types", () => {
  it("has a price-list mapping for every type", () => {
    for (const name of WASTE_TYPE_NAMES) expect(WASTE_TYPE_TO_DB[name]?.length).toBeGreaterThan(0);
  });

  it("turns old names into current ones without repeats", () => {
    expect(currentWasteTypes(["General Waste", "Concrete/Brick", "Dirt", "Construction", "Nonsense"])).toEqual([
      "Mixed Household Trash",
      "Heavy Stuff",
      "Construction Debris",
    ]);
  });

  it("prices old and new names the same way", () => {
    expect(mapWasteTypesToDb(["Construction"])).toEqual(mapWasteTypesToDb(["Construction Debris"]));
    expect(mapWasteTypesToDb(["Dirt"])).toEqual(mapWasteTypesToDb(["Heavy Stuff"]));
    expect(currentWasteTypes(["Asphalt"])).toEqual(["Heavy Stuff"]);
    expect(mapWasteTypesToDb(["Yard Waste"])).toEqual(["yardWaste"]);
    expect(mapWasteTypesToDb([])).toEqual(["constructionDebris"]);
  });
});
