import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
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
import OrderPayment from "@/pages/OrderPayment";

const A_PHONE_NUMBER = /\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/;

const page = (element: JSX.Element, path = "/") =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>
    </QueryClientProvider>,
  );

/** Ask the quote form for prices at an address and wait for its answer. */
async function quote(address: string) {
  page(<QuoteForm />);
  fireEvent.click(screen.getByRole("button", { name: /Mixed Household Trash/ }));
  fireEvent.change(screen.getByLabelText(/Delivery address/i), { target: { value: address } });
  fireEvent.click(screen.getByRole("button", { name: "Get My Instant Quote" }));
  await screen.findByRole("heading", { name: /Available Dumpster Sizes in|we don't service your area/i });
}

/** What the quote form offers: each size card's price and where its buttons lead. */
function offers() {
  return screen.getAllByText(/^\d+ Yard$/).map((title) => {
    const card = title.parentElement as HTMLElement;
    const hrefOf = (name: RegExp) => within(card).queryByRole("link", { name })?.getAttribute("href") ?? null;
    return {
      size: Number.parseInt(title.textContent ?? "", 10),
      price: within(card).getByText(/^Starting at \$/).textContent?.replace("Starting at ", "") ?? "",
      bookHref: hrefOf(/^Book Now$/),
      emailHref: hrefOf(/Email to book/),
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
  it("every Book Now link opens a booking page with that size chosen at the quoted price", async () => {
    await quote("14 Wirt St SW, Leesburg, VA 20175");
    const quoted = offers();
    cleanup();

    expect(quoted.map((o) => [o.size, o.price])).toEqual([
      [10, "$520"],
      [20, "$653"],
      [30, "$724"],
    ]);
    for (const offer of quoted) {
      expect(offer.bookHref).toMatch(new RegExp(`^/book\\?zip=20175&size=${offer.size}&`));

      await openBooking(offer.bookHref as string);
      const chosen = screen.getByRole("button", { name: new RegExp(`^${offer.size} yd`), pressed: true });
      expect(chosen).toHaveTextContent(offer.price);
      expect(screen.getByRole("button", { name: "Review Order" })).toBeEnabled();
      cleanup();
    }
  });

  it("shows an estimate without Book Now where the ZIP has no prices of its own", async () => {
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
    expect(screen.queryByRole("link", { name: /Book Now/i })).not.toBeInTheDocument();
    for (const offer of quoted) {
      expect(offer.emailHref).toContain(`mailto:${business.mailto}?`);
      expect(decodeURIComponent(offer.emailHref as string)).toContain(`${offer.size} yard dumpster in 20176`);
    }
    expect(screen.getByText(/can't take online orders for 20176 yet/i)).toBeInTheDocument();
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
