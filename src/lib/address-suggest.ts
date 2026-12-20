/**
 * Address suggestions while the customer types. Uses Photon, a free address
 * search built on OpenStreetMap: no key and no account. The typed text goes to
 * Photon's server and nowhere else. If it cannot be reached the field still
 * works as a plain text box.
 */

export type AddressSuggestion = {
  /** Whole address on one line, e.g. "12000 Government Center Pkwy, Fairfax, VA 22035". */
  label: string;
  /** House number and street. Empty when only a town or area was found. */
  street: string;
  city: string;
  state: string;
  zip: string;
};

const STATE_CODES: Record<string, string> = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT",
  Delaware: "DE", "District of Columbia": "DC", Florida: "FL", Georgia: "GA", Hawaii: "HI", Idaho: "ID", Illinois: "IL",
  Indiana: "IN", Iowa: "IA", Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD",
  Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS", Missouri: "MO", Montana: "MT",
  Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
  "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK", Oregon: "OR", Pennsylvania: "PA",
  "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT",
  Vermont: "VT", Virginia: "VA", Washington: "WA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY",
};

type PhotonProperties = {
  housenumber?: string;
  street?: string;
  name?: string;
  city?: string;
  town?: string;
  village?: string;
  county?: string;
  state?: string;
  postcode?: string;
  countrycode?: string;
  type?: string;
};

/** A ZIP is the first five digits of whatever Photon holds ("22035-0001" is still 22035). */
const fiveDigits = (value: string | undefined) => (value ?? "").match(/\b\d{5}\b/)?.[0] ?? "";

/** Turn one Photon result into a suggestion. Returns null for places outside the US or with no ZIP. */
export function toSuggestion(p: PhotonProperties): AddressSuggestion | null {
  if ((p.countrycode ?? "").toUpperCase() !== "US") return null;
  const zip = fiveDigits(p.postcode);
  if (!zip) return null;
  // A street result carries its own name in `name`; a building carries the street in `street`.
  const road = p.street ?? (p.type === "street" ? p.name : "") ?? "";
  const street = [p.housenumber, road].filter(Boolean).join(" ").trim();
  const city = p.city ?? p.town ?? p.village ?? p.county ?? "";
  const state = STATE_CODES[p.state ?? ""] ?? p.state ?? "";
  const tail = [city, [state, zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const label = [street, tail].filter(Boolean).join(", ");
  return label ? { label, street, city, state, zip } : null;
}

/** Suggestions from a Photon reply, in order, without repeats. */
export function readSuggestions(reply: unknown, limit = 5): AddressSuggestion[] {
  const features = (reply as { features?: Array<{ properties?: PhotonProperties }> })?.features;
  if (!Array.isArray(features)) return [];
  const seen = new Set<string>();
  const out: AddressSuggestion[] = [];
  for (const feature of features) {
    const suggestion = toSuggestion(feature?.properties ?? {});
    if (!suggestion || seen.has(suggestion.label)) continue;
    seen.add(suggestion.label);
    out.push(suggestion);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * The map often knows the street but not the house. When the customer typed a
 * house number and the suggestion has none, keep theirs: "10455" typed plus
 * "Armstrong Street, Fairfax, VA 22030" gives "10455 Armstrong Street, ...".
 */
export function withTypedNumber(suggestion: AddressSuggestion, typed: string): AddressSuggestion {
  const number = typed.trim().match(/^\d{1,6}[A-Za-z]?(?=\s)/)?.[0];
  if (!number || !suggestion.street || /^\d/.test(suggestion.street)) return suggestion;
  return { ...suggestion, street: `${number} ${suggestion.street}`, label: `${number} ${suggestion.label}` };
}

/** A ZIP the customer typed themselves, e.g. at the end of "12 Oak St, Fairfax VA 22030". */
export function zipInText(text: string): string {
  const all = text.match(/\b\d{5}\b/g);
  return all ? all[all.length - 1] : "";
}

// Results near Northern Virginia come first; the search itself covers the whole country.
const NEAR = { lat: 38.85, lon: -77.3 };
const ENDPOINT = "https://photon.komoot.io/api/";

/** Look up suggestions for what has been typed so far. Never throws: no reply means no suggestions. */
export async function suggestAddresses(text: string, signal?: AbortSignal): Promise<AddressSuggestion[]> {
  const q = text.trim().slice(0, 120);
  if (q.length < 4) return [];
  try {
    const url = `${ENDPOINT}?q=${encodeURIComponent(q)}&limit=10&lang=en&lat=${NEAR.lat}&lon=${NEAR.lon}`;
    const reply = await fetch(url, { signal });
    if (!reply.ok) return [];
    return readSuggestions(await reply.json());
  } catch {
    return [];
  }
}
