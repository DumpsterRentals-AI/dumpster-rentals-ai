import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => import("@/test/fake-supabase"));

import { database, loudoun, setDatabase } from "@/test/fake-supabase";
import { business } from "@/config/business";
import { emailToBookHref, getQuote } from "./quote-pricing";

beforeEach(() => setDatabase(loudoun()));

describe("getQuote", () => {
  it("marks every size of a priced ZIP as bookable online", async () => {
    const quote = await getQuote("20175", ["constructionDebris"]);

    expect(quote).toMatchObject({ estimated: false, pricingZip: "20175" });
    expect(quote?.sizes).toEqual([
      { size_yards: 10, min_price: 520, bookable: true },
      { size_yards: 20, min_price: 653, bookable: true },
      { size_yards: 30, min_price: 724, bookable: true },
    ]);
  });

  it("estimates an unpriced ZIP from the nearest priced one, and marks nothing bookable", async () => {
    const quote = await getQuote("20176", ["constructionDebris"]);

    expect(quote).toMatchObject({ estimated: true, pricingZip: "20129", referenceCity: "Paeonian Springs" });
    expect(quote?.sizes).toEqual([
      { size_yards: 10, min_price: 535, bookable: false },
      { size_yards: 15, min_price: 580, bookable: false },
      { size_yards: 20, min_price: 645, bookable: false },
      { size_yards: 30, min_price: 695, bookable: false },
    ]);
  });

  it("does not mark a size bookable when the booking page has no price for it", async () => {
    // The two price lists disagree: the quote list has a 15 yard the booking list lacks.
    const tables = loudoun();
    tables.pricing_public.push({ id: "extra", zip_code: "20175", size_yards: 15, sell_price: 561, debris_type: "constructionDebris" });
    setDatabase(tables);

    const quote = await getQuote("20175", ["constructionDebris"]);

    expect(quote?.sizes.map((s) => [s.size_yards, s.bookable])).toEqual([
      [10, true],
      [15, false],
      [20, true],
      [30, true],
    ]);
  });

  it("quotes a bookable size at the price the booking page will charge", async () => {
    // Yard waste is listed higher than the lowest price the booking page takes for a 10 yard.
    setDatabase(
      database({
        areas: [{ zip: "20175", city: "Leesburg", lat: 39.08, lng: -77.58 }],
        prices: [
          { zip: "20175", size: 10, price: 560, debris: "yardWaste" },
          { zip: "20175", size: 10, price: 520, debris: "constructionDebris" },
        ],
      }),
    );

    const quote = await getQuote("20175", ["yardWaste"]);

    expect(quote?.sizes).toEqual([{ size_yards: 10, min_price: 520, bookable: true }]);
  });

  it("has no quote where nothing nearby is priced either", async () => {
    setDatabase(database({ areas: [{ zip: "20176", city: "Leesburg", lat: 39.18, lng: -77.54 }], prices: [] }));

    expect(await getQuote("20176", ["constructionDebris"])).toBeNull();
  });
});

describe("emailToBookHref", () => {
  it("opens an email to the business that already says what the customer wants", () => {
    const href = emailToBookHref({
      zip: "20176",
      sizeYards: 15,
      price: 580,
      street: "925 Devonshire Cir",
      wasteTypes: ["Mixed Household Trash", "Yard Waste"],
    });

    const [to, query] = href.split("?");
    expect(to).toBe(`mailto:${business.mailto}`);
    const fields = new URLSearchParams(query.replace(/\+/g, "%2B"));
    expect(fields.get("subject")).toBe("Booking request: 15 yard dumpster in 20176");
    const body = fields.get("body") ?? "";
    expect(body).toContain("925 Devonshire Cir, 20176");
    expect(body).toContain("Mixed Household Trash, Yard Waste");
    expect(body).toContain("$580");
  });
});
