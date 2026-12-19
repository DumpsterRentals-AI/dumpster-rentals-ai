import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  pages: [] as { data: unknown[] | null; error: { message: string } | null }[],
  ranges: [] as [number, number][],
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => ({
          range: (from: number, to: number) => {
            db.ranges.push([from, to]);
            return Promise.resolve(db.pages.shift() ?? { data: [], error: null });
          },
        }),
      }),
    }),
  },
}));

import {
  describeServiceArea,
  fetchServiceZipRows,
  joinNames,
  stateName,
  summarizeServiceArea,
  type ServiceZipRow,
} from "./service-area";
import { countOf } from "./utils";

const row = (zip: string, city: string | null, county: string | null, state: string | null): ServiceZipRow => ({
  zip,
  city,
  county,
  state,
});

describe("summarizeServiceArea", () => {
  const rows = [
    row("20176", "Leesburg", "Loudoun County", "VA"),
    row("20175", "Leesburg", "Loudoun County", "VA"),
    row("20147", "Ashburn", "Loudoun County", "VA"),
    row("22030", "Fairfax", "Fairfax County", "VA"),
    row("21701", "Frederick", "Frederick County", "MD"),
    row("25401", "Martinsburg", "Berkeley County", "WV"),
    row("25404", "Martinsburg", "Berkeley County", "WV"),
  ];

  it("counts ZIP codes and towns, and groups them by state and county", () => {
    const area = summarizeServiceArea(rows)!;
    expect(area.zipCount).toBe(7);
    expect(area.townCount).toBe(5);
    expect(area.states.map((s) => [s.code, s.name, s.zipCount])).toEqual([
      ["VA", "Virginia", 4],
      ["WV", "West Virginia", 2],
      ["MD", "Maryland", 1],
    ]);
    expect(area.states[0].counties).toEqual([
      { name: "Fairfax County", zipCount: 1, towns: ["Fairfax"] },
      { name: "Loudoun County", zipCount: 3, towns: ["Ashburn", "Leesburg"] },
    ]);
  });

  it("puts states with the same number of ZIP codes in alphabetical order", () => {
    const area = summarizeServiceArea([row("25401", "Martinsburg", "Berkeley County", "WV"), row("21701", "Frederick", "Frederick County", "MD")])!;
    expect(area.states.map((s) => s.name)).toEqual(["Maryland", "West Virginia"]);
  });

  it("counts a ZIP code once however many times it is listed", () => {
    const area = summarizeServiceArea([...rows, row("20176", "Leesburg", "Loudoun County", "VA")])!;
    expect(area.zipCount).toBe(7);
    expect(area.states[0].zipCount).toBe(4);
  });

  it("ignores rows without a five-digit ZIP code", () => {
    const area = summarizeServiceArea([...rows, row("2017", "Nowhere", "No County", "VA"), row("", "Blank", "No County", "VA"), { zip: null, city: "Null", county: "No County", state: "VA" }])!;
    expect(area.zipCount).toBe(7);
    expect(JSON.stringify(area)).not.toContain("No County");
  });

  it("counts a town once per state, even across two counties", () => {
    const area = summarizeServiceArea([
      row("22401", "Fredericksburg", "Fredericksburg City", "VA"),
      row("22407", "Fredericksburg", "Spotsylvania County", "VA"),
      row("22645", "Middletown", "Frederick County", "VA"),
      row("21769", "Middletown", "Frederick County", "MD"),
    ])!;
    // Fredericksburg (VA), Middletown (VA), Middletown (MD)
    expect(area.townCount).toBe(3);
    expect(area.states[0].counties.map((c) => c.name)).toEqual([
      "Frederick County",
      "Fredericksburg City",
      "Spotsylvania County",
    ]);
  });

  it("tidies spacing and capitals without renaming places", () => {
    const area = summarizeServiceArea([
      row(" 22101 ", "  McLean ", "Fairfax  County", " va "),
      row("22102", "mclean", "fairfax county", "VA"),
    ])!;
    expect(area.zipCount).toBe(2);
    expect(area.townCount).toBe(1);
    expect(area.states).toHaveLength(1);
    expect(area.states[0].counties).toEqual([{ name: "Fairfax County", zipCount: 2, towns: ["McLean"] }]);
  });

  it("counts a ZIP code with no state but does not list it anywhere", () => {
    const area = summarizeServiceArea([...rows, row("99999", "Somewhere", "Some County", null)])!;
    expect(area.zipCount).toBe(8);
    expect(area.states).toHaveLength(3);
    expect(JSON.stringify(area)).not.toContain("Somewhere");
  });

  it("keeps a row with no town or county", () => {
    const area = summarizeServiceArea([row("20176", null, null, "VA")])!;
    expect(area).toEqual({
      zipCount: 1,
      townCount: 0,
      states: [{ code: "VA", name: "Virginia", zipCount: 1, counties: [{ name: "", zipCount: 1, towns: [] }] }],
    });
  });

  it("returns null when there is nothing to show", () => {
    expect(summarizeServiceArea([])).toBeNull();
    expect(summarizeServiceArea([row("abc", "X", "Y", "VA")])).toBeNull();
  });
});

describe("stateName", () => {
  it("names a state from its postal code", () => {
    expect(stateName("VA")).toBe("Virginia");
    expect(stateName(" wv ")).toBe("West Virginia");
  });

  it("shows an unknown code as stored", () => {
    expect(stateName("ZZ")).toBe("ZZ");
    expect(stateName("Virginia")).toBe("Virginia");
  });
});

describe("describeServiceArea", () => {
  const area = (zipCount: number, townCount: number, names: string[]) => ({
    zipCount,
    townCount,
    states: names.map((name) => ({ code: name, name, zipCount: 1, counties: [] })),
  });

  it("names every state the list holds", () => {
    expect(describeServiceArea(area(169, 107, ["Virginia", "Maryland", "West Virginia"]))).toBe(
      "We deliver to 169 ZIP codes in 107 towns and cities across Virginia, Maryland and West Virginia.",
    );
  });

  it("reads naturally for one state, one town or one ZIP code", () => {
    expect(describeServiceArea(area(12, 5, ["Virginia"]))).toBe(
      "We deliver to 12 ZIP codes in 5 towns and cities in Virginia.",
    );
    expect(describeServiceArea(area(1, 1, ["Virginia"]))).toBe("We deliver to 1 ZIP code in 1 town in Virginia.");
  });

  it("leaves out what the list does not hold", () => {
    expect(describeServiceArea(area(3, 0, ["Virginia", "Maryland"]))).toBe(
      "We deliver to 3 ZIP codes across Virginia and Maryland.",
    );
    expect(describeServiceArea(area(3, 0, []))).toBe("We deliver to 3 ZIP codes.");
  });

  it("never says more than the list holds", () => {
    const text = describeServiceArea(summarizeServiceArea([row("20176", "Leesburg", "Loudoun County", "VA")])!);
    expect(text).toBe("We deliver to 1 ZIP code in 1 town in Virginia.");
    expect(text).not.toMatch(/states|nationwide|growing|expanding/i);
  });
});

describe("joinNames and countOf", () => {
  it("joins names the way a sentence would", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["Virginia"])).toBe("Virginia");
    expect(joinNames(["Virginia", "Maryland"])).toBe("Virginia and Maryland");
    expect(joinNames(["Virginia", "Maryland", "West Virginia"])).toBe("Virginia, Maryland and West Virginia");
  });

  it("picks the singular or plural noun", () => {
    expect(countOf(1, "ZIP code", "ZIP codes")).toBe("1 ZIP code");
    expect(countOf(0, "ZIP code", "ZIP codes")).toBe("0 ZIP codes");
    expect(countOf(113, "ZIP code", "ZIP codes")).toBe("113 ZIP codes");
  });
});

describe("fetchServiceZipRows", () => {
  beforeEach(() => {
    db.pages = [];
    db.ranges = [];
  });

  const page = (n: number, start = 0) =>
    Array.from({ length: n }, (_, i) => row(String(10000 + start + i), "Town", "County", "VA"));

  it("reads a short list in one request", async () => {
    db.pages = [{ data: page(169), error: null }];
    expect(await fetchServiceZipRows()).toHaveLength(169);
    expect(db.ranges).toEqual([[0, 999]]);
  });

  it("keeps reading while pages come back full, so a long list is not cut short", async () => {
    db.pages = [
      { data: page(1000), error: null },
      { data: page(1000, 1000), error: null },
      { data: page(5, 2000), error: null },
    ];
    expect(await fetchServiceZipRows()).toHaveLength(2005);
    expect(db.ranges).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("fails rather than return part of the list", async () => {
    db.pages = [
      { data: page(1000), error: null },
      { data: null, error: { message: "permission denied" } },
    ];
    await expect(fetchServiceZipRows()).rejects.toMatchObject({ message: "permission denied" });
  });
});
