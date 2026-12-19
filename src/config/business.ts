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

/**
 * One real customer review, shown under the home page's first screen. Leave it
 * null until there is a real one to quote: `source` is where it was posted
 * (e.g. "Google") and `date` is when.
 */
export const featuredReview: { text: string; name: string; source: string; date: string } | null = null;
