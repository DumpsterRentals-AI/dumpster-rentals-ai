import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SIZES } from "@/lib/dumpster-sizes";

type PriceState = { data?: Record<number, number>; isLoading: boolean; isError: boolean };

// What Supabase answered, set per test. No price is written in the pages.
const prices = vi.hoisted(() => ({ state: { data: {}, isLoading: false, isError: false } as PriceState }));

vi.mock("@/lib/starting-prices", () => ({ useStartingPrices: () => prices.state }));

import DumpsterPrices from "@/pages/DumpsterPrices";
import HowItWorks from "@/pages/HowItWorks";

const show = (page: JSX.Element) => render(<MemoryRouter>{page}</MemoryRouter>);
const main = () => screen.getByRole("main");
const hrefs = () =>
  within(main())
    .getAllByRole("link")
    .map((a) => a.getAttribute("href"));

beforeEach(() => {
  prices.state = { data: {}, isLoading: false, isError: false };
});

describe("how it works page", () => {
  it("walks through the rental in five numbered steps", () => {
    show(<HowItWorks />);

    expect(screen.getByRole("heading", { level: 1, name: "How to rent a dumpster" })).toBeInTheDocument();
    expect(document.title).toBe("How to Rent a Dumpster | DumpsterRentals.AI");

    const steps = within(main())
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(steps).toEqual([
      "Check your price",
      "Pick a size",
      "Book online",
      "We deliver the dumpster",
      "Fill it, and we pick it up",
    ]);
  });

  it("numbers the steps at the address on from the ones on the site", () => {
    show(<HowItWorks />);

    const online = within(screen.getByRole("region", { name: "On this site" })).getByRole("list");
    const onSite = within(screen.getByRole("region", { name: "At your address" })).getByRole("list");
    expect(within(online).getAllByRole("listitem")).toHaveLength(3);
    expect(within(onSite).getAllByRole("listitem")).toHaveLength(2);
    expect(onSite).toHaveAttribute("start", "4");
  });

  it("links each step to where it happens", () => {
    show(<HowItWorks />);

    expect(hrefs()).toEqual(expect.arrayContaining(["/quote", "/size-helper", "/dumpster-sizes", "/faqs", "/contact"]));
    // The strip at the top jumps to a step that exists.
    for (const n of [1, 2, 3, 4, 5]) {
      expect(hrefs()).toContain(`#step-${n}`);
      expect(document.getElementById(`step-${n}`)).not.toBeNull();
    }
  });

  it("states no price, rating or delivery promise", () => {
    show(<HowItWorks />);

    expect(main().textContent).not.toMatch(/\$\d|\d\s?%|guarantee|same-day|next-day|\bstars?\b/i);
  });
});

describe("prices page", () => {
  const row = (yd: number) => screen.getByRole("row", { name: new RegExp(`^${yd} yard`) });

  it("lists every size with the price Supabase gave for it", () => {
    prices.state = { data: { 10: 470, 20: 575 }, isLoading: false, isError: false };
    show(<DumpsterPrices />);

    expect(screen.getByRole("heading", { level: 1, name: "Roll off dumpster prices" })).toBeInTheDocument();
    expect(document.title).toBe("Roll Off Dumpster Prices | DumpsterRentals.AI");
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(SIZES.length + 1);

    expect(row(10)).toHaveTextContent("$470");
    expect(row(20)).toHaveTextContent("$575");
    expect(row(15)).not.toHaveTextContent("$");
    for (const size of SIZES) {
      expect(within(row(size.yd)).getByRole("link", { name: `${size.yd} yard` })).toHaveAttribute(
        "href",
        `/dumpster-sizes/${size.yd}-yard`,
      );
    }
  });

  it("offers a quote for a size Supabase has no price for", () => {
    prices.state = { data: { 10: 470 }, isLoading: false, isError: false };
    show(<DumpsterPrices />);

    expect(row(40)).not.toHaveTextContent("$");
    expect(within(row(40)).getByRole("link", { name: "Ask for a quote" })).toHaveAttribute("href", "/contact");
    expect(within(row(10)).queryByRole("link", { name: "Ask for a quote" })).toBeNull();
  });

  it("writes no dollar figure of its own", () => {
    show(<DumpsterPrices />);

    expect(main().textContent).not.toMatch(/\$\s?\d/);
  });

  it("shows nothing in the price column while prices load", () => {
    prices.state = { data: undefined, isLoading: true, isError: false };
    show(<DumpsterPrices />);

    expect(main().textContent).not.toMatch(/\$\s?\d/);
    expect(screen.queryByRole("link", { name: "Ask for a quote" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("says so when prices can't be read, and still leads to the quote form", () => {
    prices.state = { data: undefined, isLoading: false, isError: true };
    show(<DumpsterPrices />);

    expect(screen.getByRole("status")).toHaveTextContent("Prices didn't load");
    expect(main().textContent).not.toMatch(/\$\s?\d/);
    expect(screen.queryByRole("link", { name: "Ask for a quote" })).toBeNull();
    expect(hrefs()).toContain("/quote");
  });

  it("leads to the quote form and the size helper", () => {
    show(<DumpsterPrices />);

    expect(within(main()).getAllByRole("link", { name: "Check your price" })).toHaveLength(2);
    expect(hrefs()).toEqual(expect.arrayContaining(["/quote", "/size-helper"]));
  });
});
