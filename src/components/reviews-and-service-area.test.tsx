import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomerReview } from "@/config/business";
import type { ServiceArea } from "@/lib/service-area";

type Summary = { rating: number; count: number; source: string; url: string; asOf: string };

// What the business has filled in, set per test. The shipped config is empty.
const config = vi.hoisted(() => ({
  reviews: [] as CustomerReview[],
  reviewSummary: null as Summary | null,
  leaveReviewUrl: null as string | null,
  area: undefined as ServiceArea | null | undefined,
}));

vi.mock("@/config/business", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config/business")>();
  return {
    ...actual,
    get reviews() {
      return config.reviews;
    },
    get reviewSummary() {
      return config.reviewSummary;
    },
    get leaveReviewUrl() {
      return config.leaveReviewUrl;
    },
  };
});

vi.mock("@/lib/service-area", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/service-area")>();
  return { ...actual, useServiceArea: () => ({ data: config.area }) };
});

import ReviewsSection from "@/components/ReviewsSection";
import ServiceAreaSection from "@/components/ServiceAreaSection";
import Reviews from "@/pages/Reviews";

const review = (n: number, extra: Partial<CustomerReview> = {}): CustomerReview => ({
  text: `Review number ${n}.`,
  name: `Customer ${n}`,
  source: "Google",
  date: "March 2027",
  ...extra,
});

const show = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

// Figures the old page stated with nothing behind them.
const UNBACKED = /\d(\.\d)?\s*\/\s*5|out of 5|\d+\s*\+|\d+\s*%|hundreds|satisfied|real reviews/i;

beforeEach(() => {
  config.reviews = [];
  config.reviewSummary = null;
  config.leaveReviewUrl = null;
  config.area = undefined;
});

describe("home page review section", () => {
  it("shows nothing while there are no real reviews", () => {
    const { container } = show(<ReviewsSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows each review with where and when it was posted", () => {
    config.reviews = [review(1, { rating: 4, url: "https://example.com/r/1" }), review(2)];
    show(<ReviewsSection />);

    expect(screen.getByRole("heading", { name: "Customer reviews" })).toBeInTheDocument();
    expect(screen.getByText("“Review number 1.”")).toBeInTheDocument();
    expect(screen.getByText("Customer 1")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Google review" })).toHaveAttribute("href", "https://example.com/r/1");
    expect(screen.getAllByText(/March 2027/)).toHaveLength(2);
  });

  it("shows stars only for a review that has a star rating", () => {
    config.reviews = [review(1, { rating: 4 }), review(2)];
    show(<ReviewsSection />);
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(screen.getByRole("img", { name: "4 out of 5 stars" })).toBeInTheDocument();
  });

  it("shows no overall rating unless one is set, and then names its source and date", () => {
    config.reviews = [review(1)];
    const first = show(<ReviewsSection />);
    expect(first.container.textContent).not.toMatch(/out of 5/);
    first.unmount();

    config.reviewSummary = { rating: 4.7, count: 38, source: "Google", url: "https://example.com/all", asOf: "March 2027" };
    show(<ReviewsSection />);
    expect(screen.getByText("4.7 out of 5")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "38 Google reviews" })).toHaveAttribute("href", "https://example.com/all");
    expect(screen.getByText(/as of March 2027/)).toBeInTheDocument();
  });

  it("shows three and links to the rest", () => {
    config.reviews = [review(1), review(2), review(3), review(4)];
    show(<ReviewsSection />);
    expect(screen.getAllByRole("figure")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Read all 4 reviews" })).toHaveAttribute("href", "/reviews");
  });
});

describe("reviews page", () => {
  it("says there are no published reviews yet, with no ratings or counts", () => {
    show(<Reviews />);
    const main = screen.getByRole("main");

    expect(within(main).getByRole("heading", { level: 1, name: "Customer reviews" })).toBeInTheDocument();
    expect(within(main).getByText(/haven't published any customer reviews yet/)).toBeInTheDocument();
    expect(within(main).queryAllByRole("figure")).toHaveLength(0);
    expect(main.textContent).not.toMatch(UNBACKED);
    expect(main.textContent).not.toMatch(/\d/);
  });

  it("sends the customer on to the price check", () => {
    show(<Reviews />);
    const main = screen.getByRole("main");
    expect(within(main).getByRole("link", { name: "Check your price" })).toHaveAttribute("href", "/quote");
  });

  it("asks for feedback by email until there is a place to leave a review", () => {
    const first = show(<Reviews />);
    const email = within(screen.getByRole("main")).getByRole("link", { name: /@/ });
    expect(email.getAttribute("href")).toMatch(/^mailto:/);
    first.unmount();

    config.leaveReviewUrl = "https://example.com/write-a-review";
    show(<Reviews />);
    expect(screen.getByRole("link", { name: "Leave a review" })).toHaveAttribute(
      "href",
      "https://example.com/write-a-review",
    );
  });

  it("lists every real review once there are some", () => {
    config.reviews = [review(1), review(2), review(3), review(4)];
    show(<Reviews />);
    const main = screen.getByRole("main");
    expect(within(main).getAllByRole("figure")).toHaveLength(4);
    expect(within(main).queryByText(/haven't published/)).not.toBeInTheDocument();
  });
});

describe("home page service-area section", () => {
  const area: ServiceArea = {
    zipCount: 4,
    townCount: 3,
    states: [
      {
        code: "VA",
        name: "Virginia",
        zipCount: 3,
        counties: [{ name: "Loudoun County", zipCount: 3, towns: ["Ashburn", "Leesburg"] }],
      },
      {
        code: "MD",
        name: "Maryland",
        zipCount: 1,
        counties: [{ name: "Frederick County", zipCount: 1, towns: ["Frederick"] }],
      },
    ],
  };

  it("says where we deliver from the live list", () => {
    config.area = area;
    const { container } = show(<ServiceAreaSection />);

    expect(screen.getByRole("heading", { name: "Where we deliver" })).toBeInTheDocument();
    expect(screen.getByText(/We deliver to 4 ZIP codes in 3 towns and cities across Virginia and Maryland\./)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Virginia.*3 ZIP codes/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Maryland.*1 ZIP code$/ })).toBeInTheDocument();
    expect(screen.getByText("Loudoun County")).toBeInTheDocument();
    expect(screen.getByText("Ashburn, Leesburg")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/28|nationwide|expanding|growing/i);
  });

  it("states no numbers and no places when the list can't be read", () => {
    for (const unread of [undefined, null]) {
      config.area = unread;
      const { container, unmount } = show(<ServiceAreaSection />);
      expect(container.textContent).not.toMatch(/\d/);
      expect(container.textContent).not.toMatch(/states|nationwide|Virginia|Maryland/i);
      expect(screen.getByRole("link", { name: "Check your price" })).toHaveAttribute("href", "/quote");
      unmount();
    }
  });
});
