/**
 * The street address a customer gave the quote form, kept for the booking page
 * so they don't type it twice. It stays in this browser tab (sessionStorage)
 * and is not sent anywhere from here.
 */

/** Key used to pass the quoted address to the booking page in this browser tab. */
export const QUOTE_HANDOFF_KEY = "dra-quote-address";

export type QuoteHandoff = {
  /** The ZIP the prices were shown for. */
  zip: string;
  /** Street line only, e.g. "925 Devonshire Cir". */
  address: string;
};

export function saveQuoteHandoff(quote: QuoteHandoff): void {
  try {
    sessionStorage.setItem(QUOTE_HANDOFF_KEY, JSON.stringify(quote));
  } catch {
    // Private browsing can block storage. The ZIP still travels in the link.
  }
}

export function clearQuoteHandoff(): void {
  try {
    sessionStorage.removeItem(QUOTE_HANDOFF_KEY);
  } catch {
    // Nothing was stored.
  }
}

/**
 * The quoted address, but only for the ZIP the booking page was opened with:
 * an address from an earlier quote for somewhere else is ignored.
 */
export function readQuoteHandoff(zip: string): QuoteHandoff | null {
  try {
    const raw = sessionStorage.getItem(QUOTE_HANDOFF_KEY);
    if (!raw) return null;
    const quote = JSON.parse(raw) as QuoteHandoff;
    if (!quote || typeof quote.address !== "string" || typeof quote.zip !== "string") return null;
    const address = quote.address.trim();
    return address && quote.zip === zip ? { zip, address } : null;
  } catch {
    return null;
  }
}
