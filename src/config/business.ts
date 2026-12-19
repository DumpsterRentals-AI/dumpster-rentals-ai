export const business = {
  name: "DumpsterRentals.AI",
  email: "contact@Wasteenterprises.com",
  mailto: "contact@wasteenterprises.com",
  hours: "Mon–Fri 7am–7pm, Sat 8am–5pm",
  /**
   * Roughly the middle of the service area (Dulles, VA). Address suggestions
   * near here are listed first; it does not limit where a customer can be.
   */
  serviceCenter: { lat: 38.95, lng: -77.45 },
} as const;

/**
 * The photo on the right of the home page's first screen: a file in `public/`,
 * e.g. "/hero.jpg". It must be a photo the business owns or has licensed.
 * Left empty, the page draws a to-scale dumpster there instead.
 */
export const heroPhoto: { src: string; alt: string } | null = null;

/** One customer review, quoted word for word from where the customer posted it. */
export type CustomerReview = {
  /** The customer's own words, unedited. */
  text: string;
  /** The customer's name as it appears where they posted it, e.g. "Dana R.". */
  name: string;
  /** Where it was posted, e.g. "Google". */
  source: string;
  /** When it was posted, e.g. "March 2027". */
  date: string;
  /** Stars out of 5, when the source uses stars. */
  rating?: 1 | 2 | 3 | 4 | 5;
  /** A link to the review, or to the page it is on. */
  url?: string;
};

/**
 * Real customer reviews only. The home page's review section and the /reviews
 * page show what is listed here and nothing else. While the list is empty the
 * home page section is hidden and /reviews says there are none yet.
 */
export const reviews: CustomerReview[] = [];

/**
 * The overall rating on one review site, copied from that site, e.g.
 * { rating: 4.7, count: 38, source: "Google", url: "https://...", asOf: "March 2027" }.
 * It is shown with its source and date. Leave it null unless `url` leads to
 * the page the numbers came from.
 */
export const reviewSummary: { rating: number; count: number; source: string; url: string; asOf: string } | null =
  null;

/** Where a customer can leave a review, e.g. the business's Google "write a review" link. */
export const leaveReviewUrl: string | null = null;

/**
 * One review to show under the home page's first screen, e.g. `reviews[0]`.
 * Leave it null until there is a real one to quote.
 */
export const featuredReview: CustomerReview | null = null;
