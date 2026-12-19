import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Supabase is not called: the ZIP is in the service area and has one made-up test price.
vi.mock("@/lib/booking", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/booking")>()),
  isServiceable: vi.fn(async () => true),
  fetchSizeOptions: vi.fn(async () => [
    {
      size_yards: 20,
      base_price: 100,
      tax_rate: 0,
      rental_period_days: 10,
      tonnage_included: 2,
      tonnage_overage_rate: null,
      pricing_id: "test-pricing",
    },
  ]),
}));
vi.mock("@/lib/payments", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/payments")>()),
  checkoutEnabled: vi.fn(async () => false),
}));

import Book from "@/pages/Book";

const showBookingPage = async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/book?zip=20132"]}>
        <Book />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return screen.findByRole("button", { name: "Review Order" });
};

// Fields are found by the id their label points at.
const type = (fieldId: string, value: string) =>
  fireEvent.change(document.getElementById(fieldId) as HTMLInputElement, { target: { value } });

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
};

// jsdom has no ResizeObserver, which the checkbox measures itself with.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
  window.scrollTo = vi.fn();
  sessionStorage.clear();
});

describe("booking form", () => {
  it("tells the customer which fields are missing when the form is sent empty", async () => {
    fireEvent.click(await showBookingPage());

    expect(await screen.findByText("Please enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid phone number.")).toBeInTheDocument();
    expect(screen.getByText("Please enter the full delivery address.")).toBeInTheDocument();
    expect(screen.getByText("Please choose a delivery date.")).toBeInTheDocument();
    expect(screen.getByText("Please confirm the spot will be clear.")).toBeInTheDocument();
    // An empty email is allowed, so it gets no message.
    expect(screen.queryByText("Please enter a valid email address.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review Order" })).toBeInTheDocument();
  });

  it("rejects an email the browser lets through but that has no domain ending", async () => {
    const review = await showBookingPage();
    type("customerEmail", "name@example");
    fireEvent.click(review);

    expect(await screen.findByText("Please enter a valid email address.")).toBeInTheDocument();
  });

  it("moves on to the review step when the details are valid", async () => {
    const review = await showBookingPage();
    type("customerName", "Test Customer");
    type("customerPhone", "(555) 010-0199");
    type("address", "1 Test Street");
    type("deliveryDate", tomorrow());
    fireEvent.click(screen.getByRole("checkbox", { name: /clear/i }));
    fireEvent.click(review);

    expect(await screen.findByRole("button", { name: /Place Order/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Review Order" })).not.toBeInTheDocument();
  });
});
