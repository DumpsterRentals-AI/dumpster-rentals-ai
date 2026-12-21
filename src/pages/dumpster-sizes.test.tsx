import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SIZES } from "@/lib/dumpster-sizes";

type PriceState = { data?: Record<number, number>; isLoading: boolean; isError: boolean };

// What Supabase answered, set per test. No price is written in the pages.
const prices = vi.hoisted(() => ({ state: { data: {}, isLoading: false, isError: false } as PriceState }));

vi.mock("@/lib/starting-prices", () => ({ useStartingPrices: () => prices.state }));
// The aerial-photo spot picker has nothing to do with the size list.
vi.mock("@/components/PlacementTool", () => ({ default: () => null }));

import DumpsterSizes from "@/pages/DumpsterSizes";
import DumpsterSizeDetail from "@/pages/DumpsterSizeDetail";

const show = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/dumpster-sizes" element={<DumpsterSizes />} />
        <Route path="/dumpster-sizes/:size" element={<DumpsterSizeDetail />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  prices.state = { data: { 10: 470, 15: 528, 20: 575, 30: 595 }, isLoading: false, isError: false };
});

describe("dumpster sizes page", () => {
  const table = () => screen.getByRole("table");
  // A row's name starts with the description of its drawing, so a row is found by its size link.
  const row = (yd: number) =>
    within(table()).getByRole("link", { name: `${yd} Yard` }).closest("tr") as HTMLTableRowElement;
  const cells = (yd: number) => within(row(yd)).getAllByRole("cell");

  it("is one table of sizes under one heading, with no quote form", () => {
    show("/dumpster-sizes");

    expect(screen.getAllByRole("heading", { name: "Dumpster Sizes" })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Dumpster Sizes" })).toBeInTheDocument();
    expect(within(table()).getAllByRole("columnheader").map((th) => th.textContent)).toEqual([
      "Size",
      "Pickup Truck Loads",
      "Typical Weight",
      "Best For",
      "Dimensions",
      "Driveway Fit",
    ]);
    expect(within(table()).getAllByRole("row")).toHaveLength(SIZES.length + 1);
    expect(screen.queryByRole("button", { name: "Get My Instant Quote" })).not.toBeInTheDocument();
  });

  it("fills every column for every size and links each size to its own page", () => {
    show("/dumpster-sizes");

    for (const size of SIZES) {
      expect(within(row(size.yd)).getByRole("link", { name: `${size.yd} Yard` })).toHaveAttribute(
        "href",
        `/dumpster-sizes/${size.yd}-yard`,
      );
      const values = cells(size.yd);
      expect(values).toHaveLength(5);
      // Each cell holds its column name, for phones, and then a value.
      for (const cell of values) expect((cell.lastElementChild?.textContent ?? "").trim()).not.toBe("");
    }
  });

  it("lists the 12 yard between the 10 and the 15", () => {
    show("/dumpster-sizes");

    const names = within(table())
      .getAllByRole("rowheader")
      .map((th) => within(th).getByRole("link").textContent);
    expect(names).toEqual(["10 Yard", "12 Yard", "15 Yard", "20 Yard", "30 Yard", "40 Yard"]);
    expect(cells(12).map((cell) => cell.lastElementChild?.textContent)).toEqual([
      "About 5",
      "1–2 tons",
      "Yard cleanups, bathroom remodels",
      "14 × 7.5 × 4 ft",
      "Fits most driveways",
    ]);
  });

  it("gives each drawing one width, so it cannot push the size name out of its cell", () => {
    show("/dumpster-sizes");

    const drawings = within(table()).getAllByRole("img");
    expect(drawings).toHaveLength(SIZES.length);
    for (const drawing of drawings) {
      expect([...drawing.classList].filter((name) => /^w-/.test(name))).toEqual(["w-28"]);
    }
  });

  it("points construction sites to the 30 yard", () => {
    show("/dumpster-sizes");

    const [, , bestFor, , fit] = cells(30).map((cell) => cell.lastElementChild?.textContent ?? "");
    expect(bestFor).toMatch(/^Construction sites/);
    expect(fit).toBe("Best on a construction site");
  });

  it("shows the price Supabase gave for a size, and asks for a quote where it gave none", () => {
    show("/dumpster-sizes");

    expect(row(10)).toHaveTextContent("From $470");
    expect(row(12)).toHaveTextContent("Ask for a quote");
    expect(row(12)).not.toHaveTextContent("$");
    expect(row(40)).toHaveTextContent("Ask for a quote");
  });
});

describe("size pages", () => {
  it("has a page for every size in the table", () => {
    for (const size of SIZES) {
      const { unmount } = show(`/dumpster-sizes/${size.yd}-yard`);
      expect(screen.getByRole("heading", { level: 1, name: `${size.yd}-Yard Dumpster Rental` })).toBeInTheDocument();
      unmount();
    }
  });

  it("offers booking for a size with a price", () => {
    show("/dumpster-sizes/15-yard");

    expect(screen.getByRole("link", { name: "Book This Size" })).toHaveAttribute("href", "/book?size=15");
  });

  it("asks for a quote, not a booking, for a size with no price", () => {
    show("/dumpster-sizes/12-yard");

    expect(screen.getByRole("link", { name: "Ask for a Quote" })).toHaveAttribute("href", "/contact");
    expect(screen.queryByRole("link", { name: "Book This Size" })).not.toBeInTheDocument();
  });

  it("keeps the booking button while prices are still loading", () => {
    prices.state = { isLoading: true, isError: false };
    show("/dumpster-sizes/12-yard");

    expect(screen.getByRole("link", { name: "Book This Size" })).toBeInTheDocument();
  });
});
