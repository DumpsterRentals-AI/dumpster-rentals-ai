import { beforeEach, describe, expect, it } from "vitest";
import {
  newLookupSession,
  pickAddress,
  readPlace,
  shouldSuggest,
  suggestAddresses,
  zipFromText,
  type PlaceLike,
  type PlacesLike,
  type PredictionLike,
} from "./address-lookup";
import { QUOTE_HANDOFF_KEY, clearQuoteHandoff, readQuoteHandoff, saveQuoteHandoff } from "./quote-handoff";

/** An invented address, used throughout. */
const PLACE: PlaceLike = {
  formattedAddress: "100 Example St, Leesburg, VA 20176, USA",
  location: { lat: () => 39.1, lng: () => -77.5 },
  addressComponents: [
    { longText: "100", shortText: "100", types: ["street_number"] },
    { longText: "Example Street", shortText: "Example St", types: ["route"] },
    { longText: "Leesburg", shortText: "Leesburg", types: ["locality", "political"] },
    { longText: "20176", shortText: "20176", types: ["postal_code"] },
  ],
};

function prediction(id: string, main: string, rest: string, place: PlaceLike = PLACE) {
  const fetched: string[][] = [];
  const made: PredictionLike = {
    placeId: id,
    text: { text: `${main}, ${rest}`, toString: () => `${main}, ${rest}` },
    mainText: { text: main, toString: () => main },
    secondaryText: { text: rest, toString: () => rest },
    toPlace: () => ({
      ...place,
      fetchFields: async ({ fields }) => {
        fetched.push(fields);
      },
    }),
  };
  return { made, fetched };
}

/** A stand-in for Google's library that records what it was asked. */
function fakePlaces(options: { rejectFilter?: boolean; failAlways?: boolean; predictions?: PredictionLike[] } = {}) {
  const requests: Array<Record<string, unknown>> = [];
  let tokens = 0;
  const library: PlacesLike = {
    AutocompleteSessionToken: class {
      n = ++tokens;
    },
    AutocompleteSuggestion: {
      async fetchAutocompleteSuggestions(request) {
        requests.push(request);
        if (options.failAlways) throw new Error("Places API is not enabled");
        if (options.rejectFilter && request.includedPrimaryTypes) throw new Error("Invalid includedPrimaryTypes");
        const list = options.predictions ?? [prediction("p1", "100 Example St", "Leesburg, VA, USA").made];
        return { suggestions: [{ placePrediction: null }, ...list.map((placePrediction) => ({ placePrediction }))] };
      },
    },
  };
  return { library, requests, tokenCount: () => tokens };
}

describe("reading a ZIP out of what was typed", () => {
  it("takes a bare ZIP, with or without the +4 part", () => {
    expect(zipFromText("20176")).toBe("20176");
    expect(zipFromText("  20176-1234 ")).toBe("20176");
  });

  it("does not mistake a house number or a longer address for a ZIP", () => {
    expect(zipFromText("12345 Main St")).toBeNull();
    expect(zipFromText("2017")).toBeNull();
    expect(zipFromText("201766")).toBeNull();
    expect(zipFromText("")).toBeNull();
  });
});

describe("deciding when to ask Google", () => {
  it("waits for three characters and ignores a ZIP being typed", () => {
    expect(shouldSuggest("10")).toBe(false);
    expect(shouldSuggest("201")).toBe(false);
    expect(shouldSuggest("20176-12")).toBe(false);
    expect(shouldSuggest("100 Ex")).toBe(true);
    expect(shouldSuggest("Main")).toBe(true);
  });
});

describe("reading a place Google looked up", () => {
  it("keeps the street line, the ZIP and the position", () => {
    expect(readPlace(PLACE)).toEqual({
      location: { lat: 39.1, lng: -77.5 },
      label: "100 Example St, Leesburg, VA 20176, USA",
      street: "100 Example St",
      zip: "20176",
      exact: true,
    });
  });

  it("marks a street with no house number as not exact", () => {
    const street = readPlace({
      ...PLACE,
      addressComponents: PLACE.addressComponents!.filter((c) => !c.types?.includes("street_number")),
    });
    expect(street?.exact).toBe(false);
    expect(street?.street).toBe("Example St");
  });

  it("leaves the ZIP empty when Google gives none, or one that is not five digits", () => {
    const none = readPlace({ ...PLACE, addressComponents: [] });
    expect(none?.zip).toBe("");
    const odd = readPlace({ ...PLACE, addressComponents: [{ shortText: "K1A 0B1", types: ["postal_code"] }] });
    expect(odd?.zip).toBe("");
  });

  it("returns nothing for a place with no position", () => {
    expect(readPlace({ ...PLACE, location: null })).toBeNull();
    expect(readPlace({ ...PLACE, location: { lat: Number.NaN, lng: 0 } })).toBeNull();
  });
});

describe("asking for suggestions", () => {
  it("asks for US addresses near the service area and lists them", async () => {
    const { library, requests } = fakePlaces();
    const session = newLookupSession();

    const list = await suggestAddresses("100 Ex", session, library);

    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      id: "p1",
      main: "100 Example St",
      rest: "Leesburg, VA, USA",
      label: "100 Example St, Leesburg, VA, USA",
    });
    expect(requests[0]).toMatchObject({
      input: "100 Ex",
      includedRegionCodes: ["us"],
      includedPrimaryTypes: ["street_address", "premise", "subpremise", "route"],
    });
    expect(requests[0].locationBias).toMatchObject({ radius: 50_000 });
    expect(requests[0].sessionToken).toBe(session.token);
  });

  it("uses one token for every keystroke of the same address", async () => {
    const { library, requests, tokenCount } = fakePlaces();
    const session = newLookupSession();

    await suggestAddresses("100", session, library);
    await suggestAddresses("100 Ex", session, library);

    expect(tokenCount()).toBe(1);
    expect(requests[1].sessionToken).toBe(requests[0].sessionToken);
  });

  it("asks once more without the address filter when Google turns the filter down, and remembers", async () => {
    const { library, requests } = fakePlaces({ rejectFilter: true });
    const session = newLookupSession();

    const first = await suggestAddresses("100 Ex", session, library);
    expect(first).toHaveLength(1);
    expect(requests).toHaveLength(2);
    expect(requests[1].includedPrimaryTypes).toBeUndefined();

    await suggestAddresses("100 Exa", session, library);
    expect(requests).toHaveLength(3);
    expect(requests[2].includedPrimaryTypes).toBeUndefined();
  });

  it("fails when Google can't be asked at all, so the box can fall back to plain typing", async () => {
    const { library, requests } = fakePlaces({ failAlways: true });
    await expect(suggestAddresses("100 Ex", newLookupSession(), library)).rejects.toThrow();
    expect(requests).toHaveLength(2);
  });

  it("shows at most five", async () => {
    const predictions = Array.from({ length: 8 }, (_, i) => prediction(`p${i}`, `${i} Example St`, "Leesburg, VA").made);
    const { library } = fakePlaces({ predictions });
    expect(await suggestAddresses("Example", newLookupSession(), library)).toHaveLength(5);
  });
});

describe("picking a suggestion", () => {
  it("looks the place up, returns its ZIP and ends the session", async () => {
    const { made, fetched } = prediction("p1", "100 Example St", "Leesburg, VA, USA");
    const { library, tokenCount } = fakePlaces({ predictions: [made] });
    const session = newLookupSession();
    const [suggestion] = await suggestAddresses("100 Ex", session, library);

    const found = await pickAddress(suggestion, session);

    expect(found).toMatchObject({ zip: "20176", street: "100 Example St", exact: true });
    expect(fetched).toEqual([["formattedAddress", "addressComponents", "location"]]);
    expect(session.token).toBeNull();

    // The next address typed starts a new session.
    await suggestAddresses("200 Ot", session, library);
    expect(tokenCount()).toBe(2);
  });

  it("falls back to the suggestion's own text when Google sends no formatted address", async () => {
    const { made } = prediction("p1", "100 Example St", "Leesburg, VA, USA", { ...PLACE, formattedAddress: null });
    const { library } = fakePlaces({ predictions: [made] });
    const session = newLookupSession();
    const [suggestion] = await suggestAddresses("100 Ex", session, library);
    expect((await pickAddress(suggestion, session))?.label).toBe("100 Example St, Leesburg, VA, USA");
  });

  it("ends the session even when the lookup fails", async () => {
    const failing: PredictionLike = {
      ...prediction("p1", "100 Example St", "Leesburg, VA, USA").made,
      toPlace: () => ({
        fetchFields: async () => {
          throw new Error("network");
        },
      }),
    };
    const { library } = fakePlaces({ predictions: [failing] });
    const session = newLookupSession();
    const [suggestion] = await suggestAddresses("100 Ex", session, library);

    await expect(pickAddress(suggestion, session)).rejects.toThrow("network");
    expect(session.token).toBeNull();
  });
});

describe("handing the quoted address to the booking page", () => {
  beforeEach(() => sessionStorage.clear());

  it("returns the street for the ZIP it was quoted for", () => {
    saveQuoteHandoff({ zip: "20176", address: "100 Example St" });
    expect(readQuoteHandoff("20176")).toEqual({ zip: "20176", address: "100 Example St" });
  });

  it("ignores an address quoted for a different ZIP", () => {
    saveQuoteHandoff({ zip: "20176", address: "100 Example St" });
    expect(readQuoteHandoff("22030")).toBeNull();
  });

  it("returns nothing when nothing was saved, it was cleared, or the stored value is broken", () => {
    expect(readQuoteHandoff("20176")).toBeNull();

    saveQuoteHandoff({ zip: "20176", address: "100 Example St" });
    clearQuoteHandoff();
    expect(readQuoteHandoff("20176")).toBeNull();

    sessionStorage.setItem(QUOTE_HANDOFF_KEY, "{not json");
    expect(readQuoteHandoff("20176")).toBeNull();
    sessionStorage.setItem(QUOTE_HANDOFF_KEY, JSON.stringify({ zip: "20176", address: "   " }));
    expect(readQuoteHandoff("20176")).toBeNull();
    sessionStorage.setItem(QUOTE_HANDOFF_KEY, JSON.stringify({ zip: "20176" }));
    expect(readQuoteHandoff("20176")).toBeNull();
  });
});
