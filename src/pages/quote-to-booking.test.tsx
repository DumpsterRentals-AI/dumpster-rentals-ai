import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => import("@/test/fake-supabase"));
// The address box looks suggestions up on the internet. A typed ZIP is enough here.
vi.mock("@/lib/address-suggest", async (original) => ({
  ...(await original<typeof import("@/lib/address-suggest")>()),
  suggestAddresses: async () => [],
}));
// The aerial-photo spot picker has nothing to do with prices.
vi.mock("@/components/PlacementTool", () => ({ default: () => null }));

import { loudoun, setDatabase, writes } from "@/test/fake-supabase";
import { business } from "@/config/business";
import QuoteForm from "@/components/QuoteForm";
import Book from "@/pages/Book";
import Cart from "@/pages/Cart";
import OrderPayment from "@/pages/OrderPayment";

const A_PHONE_NUMBER = /\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/;

const page = (element: JSX.Element, path = "/") =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>
    </QueryClientProvider>,
  );

/**
 * Answer the quote form's two questions and wait for the cart's answer. The
 * form sends both to the cart, which looks the prices up, and the cart sends
 * the chosen size on to the booking page.
 */
async function quote(address: string) {
  page(
    <Routes>
      <Route path="/" element={<QuoteForm />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/book" element={<Book />} />
    </Routes>,
  );
  fireEvent.click(screen.getByRole("button", { name: /Mixed Household Trash/ }));
  fireEvent.change(screen.getByLabelText(/Delivery address/i), { target: { value: address } });
  fireEvent.click(screen.getByRole("button", { name: "Get My Instant Quote" }));
  await screen.findByText(/Choose the best dumpster size|we don't service/i);
}

/** The cart's card for one size. */
const cardFor = (size: number) =>
  screen.getByRole("heading", { name: `${size} Yard Roll Off` }).closest("article") as HTMLElement;

/** What the cart offers: each size card's price, and whether it can be ordered or only emailed about. */
function offers() {
  return screen.getAllByRole("heading", { name: /^\d+ Yard Roll Off$/ }).map((title) => {
    const size = Number.parseInt(title.textContent ?? "", 10);
    const card = cardFor(size);
    return {
      size,
      price: within(card).getByText(/^\$[\d,.]+$/).textContent ?? "",
      canOrder: within(card).queryByRole("button", { name: "Add to cart" }) !== null,
      emailHref: within(card).queryByRole("link", { name: "Email to book" })?.getAttribute("href") ?? null,
    };
  });
}

/** Open the booking page at a link and wait until it has looked the ZIP up. */
async function openBooking(path: string) {
  page(<Book />, path);
  await waitFor(() => expect(screen.getByRole("button", { name: "Check availability" })).toBeEnabled());
}

beforeEach(() => {
  setDatabase(loudoun());
  sessionStorage.clear();
});

describe("from a quoted price to the booking page", () => {
  it("every size added to the cart opens a booking page with that size chosen at the quoted price", async () => {
    const address = "14 Wirt St SW, Leesburg, VA 20175";
    await quote(address);
    const quoted = offers();
    cleanup();

    expect(quoted.map((o) => [o.size, o.price, o.canOrder])).toEqual([
      [10, "$520", true],
      [20, "$653", true],
      [30, "$724", true],
    ]);
    for (const offer of quoted) {
      await quote(address);
      fireEvent.click(within(cardFor(offer.size)).getByRole("button", { name: "Add to cart" }));
      fireEvent.click(screen.getByRole("button", { name: "Continue" }));

      await waitFor(() => expect(screen.getByRole("button", { name: "Check availability" })).toBeEnabled());
      expect(screen.getByLabelText(/ZIP/i)).toHaveValue("20175");
      const chosen = screen.getByRole("button", { name: new RegExp(`^${offer.size} yd`), pressed: true });
      expect(chosen).toHaveTextContent(offer.price);
      expect(screen.getByRole("button", { name: "Review Order" })).toBeEnabled();
      cleanup();
    }
  });

  it("shows an estimate with no way into the booking page where the ZIP has no prices of its own", async () => {
    await quote("925 Devonshire Cir NE, Leesburg, VA 20176");
    const quoted = offers();

    // The customer still sees what a dumpster costs nearby.
    expect(quoted.map((o) => [o.size, o.price])).toEqual([
      [10, "$535"],
      [15, "$580"],
      [20, "$645"],
      [30, "$695"],
    ]);
    expect(screen.getByText(/estimated from nearby zip 20129/i)).toBeInTheDocument();
    // But nothing sends them to a booking page that would turn them away.
    expect(screen.queryByRole("button", { name: "Add to cart" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    for (const offer of quoted) {
      expect(offer.emailHref).toContain(`mailto:${business.mailto}?`);
      expect(decodeURIComponent(offer.emailHref as string)).toContain(`${offer.size} yard dumpster in 20176`);
    }
    expect(screen.getByText(/can't take online orders for 20176 yet/i)).toBeInTheDocument();
  });

  it("offers email, not the cart, for the one size the booking page has no price for", async () => {
    // The two price lists disagree: the quote list has a 15 yard the booking list lacks.
    const tables = loudoun();
    tables.pricing_public.push({ id: "extra", zip_code: "20175", size_yards: 15, sell_price: 561, debris_type: "constructionDebris" });
    setDatabase(tables);

    await quote("14 Wirt St SW, Leesburg, VA 20175");

    expect(offers().map((o) => [o.size, o.canOrder, o.emailHref !== null])).toEqual([
      [10, true, false],
      [15, false, true],
      [20, true, false],
      [30, true, false],
    ]);
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("saves one quote request per price check and nothing else", async () => {
    await quote("925 Devonshire Cir NE, Leesburg, VA 20176");

    expect(writes).toEqual([
      { table: "quote_requests", row: { zip_code: "20176", debris_type: "Mixed Household Trash" } },
    ]);
  });
});

describe("booking page where an order can't be taken online", () => {
  it("points a serviced ZIP with no prices to email and to an estimate, not to a phone number", async () => {
    await openBooking("/book?zip=20176");

    const notice = screen.getByText(/can't take online orders for 20176 yet/i);
    expect(within(notice).getByRole("link", { name: business.email })).toHaveAttribute("href", `mailto:${business.mailto}`);
    expect(within(notice).getByRole("link", { name: /estimated price/i })).toHaveAttribute("href", "/quote");
    expect(screen.getByRole("main").textContent).not.toMatch(A_PHONE_NUMBER);
  });

  it("points a ZIP outside the service area to email, not to a phone number", async () => {
    await openBooking("/book?zip=22201");

    const notice = screen.getByText(/We don't service/);
    expect(within(notice).getByRole("link", { name: business.email })).toHaveAttribute("href", `mailto:${business.mailto}`);
    expect(screen.getByRole("main").textContent).not.toMatch(A_PHONE_NUMBER);
  });
});

describe("payment page", () => {
  it("points questions about an order to email, not to a phone number", () => {
    page(<OrderPayment />, "/order/payment");

    const line = screen.getByText(/Questions about your order\?/);
    expect(within(line).getByRole("link", { name: business.email })).toHaveAttribute("href", `mailto:${business.mailto}`);
    expect(screen.getByRole("main").textContent).not.toMatch(A_PHONE_NUMBER);
  });
});
