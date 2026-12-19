import { describe, expect, it } from "vitest";

/**
 * Contact details come from `src/config/business.ts`, which lists an email and
 * no phone number. These checks read every page and component as text, so a
 * made-up number or a "call us" can't slip back in on a screen no test opens.
 */
const sources = import.meta.glob<string>("/src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

const shipped = Object.entries(sources).filter(([path]) => !/\.(test|spec)\.tsx?$/.test(path) && !path.startsWith("/src/test/"));

const filesMatching = (pattern: RegExp) => shipped.filter(([, text]) => pattern.test(text)).map(([path]) => path);

describe("contact details on the site", () => {
  it("reads the whole site", () => {
    expect(shipped.length).toBeGreaterThan(50);
    expect(shipped.map(([path]) => path)).toEqual(
      expect.arrayContaining(["/src/pages/Book.tsx", "/src/pages/OrderPayment.tsx", "/src/lib/payments.ts"]),
    );
  });

  it("shows no placeholder phone number", () => {
    // 555 numbers are reserved for fiction: one on the site is always a placeholder.
    expect(filesMatching(/555[\s.-]?\d{4}/)).toEqual([]);
    expect(filesMatching(/tel:/)).toEqual([]);
  });

  // Take this check out when a real number is added to src/config/business.ts.
  it("tells no customer to call while the business lists no phone number", () => {
    expect(filesMatching(/\b(call us|please call|by phone\?)/i)).toEqual([]);
  });
});
