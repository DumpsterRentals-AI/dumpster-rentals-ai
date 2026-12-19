/// <reference types="google.maps" />
/**
 * Address suggestions for the quote form, from Google's Places API (New).
 *
 * The form needs one thing from an address: its ZIP code, which is what
 * service areas and prices are keyed on. Everything here works towards that,
 * and a customer can always type a bare ZIP instead.
 */
import { loadPlaces, type FoundAddress } from "@/lib/google-maps";
import { business } from "@/config/business";

/** One line in the suggestion list. */
export type AddressSuggestion = {
  id: string;
  /** "925 Devonshire Cir" */
  main: string;
  /** "Leesburg, VA, USA" */
  rest: string;
  /** Both parts, as one line. */
  label: string;
  prediction: PredictionLike;
};

/**
 * One customer typing one address. Google bills the suggestions for an address
 * together with the lookup of the one that is picked, as long as they share a
 * token, so the token lives here and is dropped once an address is picked.
 */
export type LookupSession = {
  token: unknown;
  /** Set when Google turned down the "addresses only" filter, so it is not sent again. */
  anyPlace: boolean;
};

export const newLookupSession = (): LookupSession => ({ token: null, anyPlace: false });

/** The ZIP, when the text is nothing but a ZIP code ("20176" or "20176-1234"). */
export function zipFromText(text: string): string | null {
  const match = /^\s*(\d{5})(?:-\d{4})?\s*$/.exec(text);
  return match ? match[1] : null;
}

/** Whether the text is worth asking Google about. A number on its own is a ZIP being typed. */
export function shouldSuggest(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.length >= 3 && !/^[\d\s-]+$/.test(trimmed);
}

type ComponentLike = { longText?: string | null; shortText?: string | null; types?: string[] };
type LocationLike = { lat: number | (() => number); lng: number | (() => number) };
export type PlaceLike = {
  formattedAddress?: string | null;
  addressComponents?: ComponentLike[] | null;
  location?: LocationLike | null;
};

const coordinate = (value: number | (() => number)) => (typeof value === "function" ? value() : value);

/** What the form keeps from a place Google has looked up. Null when the place has no position. */
export function readPlace(place: PlaceLike): FoundAddress | null {
  if (!place.location) return null;
  const lat = coordinate(place.location.lat);
  const lng = coordinate(place.location.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const part = (type: string) => {
    const hit = (place.addressComponents ?? []).find((c) => c.types?.includes(type));
    return (hit?.shortText ?? hit?.longText ?? "").trim();
  };
  const number = part("street_number");
  const zip = /^\d{5}$/.test(part("postal_code")) ? part("postal_code") : "";

  return {
    location: { lat, lng },
    label: (place.formattedAddress ?? "").trim(),
    street: [number, part("route")].filter(Boolean).join(" "),
    zip,
    exact: number.length > 0,
  };
}

type TextLike = { text?: string; toString(): string } | null | undefined;
export type PredictionLike = {
  placeId: string;
  text: TextLike;
  mainText?: TextLike;
  secondaryText?: TextLike;
  toPlace(): PlaceLike & { fetchFields(options: { fields: string[] }): Promise<unknown> };
};
type SuggestionLike = { placePrediction: PredictionLike | null };

/** The parts of Google's library this file uses. Tests pass a stand-in. */
export type PlacesLike = {
  AutocompleteSessionToken: new () => unknown;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions(request: Record<string, unknown>): Promise<{ suggestions: SuggestionLike[] }>;
  };
};

const words = (text: TextLike) => (text ? String(text.text ?? text.toString()) : "").trim();

/** Places that are a building or a street, so the list is addresses and not shops. */
const ADDRESS_TYPES = ["street_address", "premise", "subpremise", "route"];
/** Google's limit for a bias circle, in metres. */
const BIAS_RADIUS_M = 50_000;
const MAX_SUGGESTIONS = 5;

async function places(given?: PlacesLike): Promise<PlacesLike> {
  return given ?? ((await loadPlaces()) as unknown as PlacesLike);
}

/** Addresses that match what has been typed so far, nearest our service area first. */
export async function suggestAddresses(
  input: string,
  session: LookupSession,
  library?: PlacesLike,
): Promise<AddressSuggestion[]> {
  const lib = await places(library);
  session.token ??= new lib.AutocompleteSessionToken();

  const request = (addressesOnly: boolean): Record<string, unknown> => ({
    input,
    sessionToken: session.token,
    includedRegionCodes: ["us"],
    region: "us",
    locationBias: { center: business.serviceCenter, radius: BIAS_RADIUS_M },
    ...(addressesOnly ? { includedPrimaryTypes: ADDRESS_TYPES } : {}),
  });

  let found: SuggestionLike[];
  try {
    ({ suggestions: found } = await lib.AutocompleteSuggestion.fetchAutocompleteSuggestions(request(!session.anyPlace)));
  } catch (error) {
    if (session.anyPlace) throw error;
    // The filter is the one optional part of the request. Ask once more without it.
    session.anyPlace = true;
    ({ suggestions: found } = await lib.AutocompleteSuggestion.fetchAutocompleteSuggestions(request(false)));
  }

  const list: AddressSuggestion[] = [];
  for (const suggestion of found) {
    const prediction = suggestion.placePrediction;
    if (!prediction) continue;
    const label = words(prediction.text);
    if (!label) continue;
    list.push({
      id: prediction.placeId,
      main: words(prediction.mainText) || label,
      rest: words(prediction.mainText) ? words(prediction.secondaryText) : "",
      label,
      prediction,
    });
    if (list.length === MAX_SUGGESTIONS) break;
  }
  return list;
}

/** Look up the suggestion the customer picked. Ends the session: the next address starts a new one. */
export async function pickAddress(suggestion: AddressSuggestion, session: LookupSession): Promise<FoundAddress | null> {
  const place = suggestion.prediction.toPlace();
  try {
    await place.fetchFields({ fields: ["formattedAddress", "addressComponents", "location"] });
  } finally {
    session.token = null;
  }
  const found = readPlace(place);
  return found ? { ...found, label: found.label || suggestion.label } : null;
}
