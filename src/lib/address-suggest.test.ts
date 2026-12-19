import { describe, expect, it } from "vitest";
import { readSuggestions, toSuggestion, withTypedNumber, zipInText } from "@/lib/address-suggest";

const building = {
  housenumber: "12000",
  street: "Government Center Parkway",
  city: "Fairfax",
  state: "Virginia",
  postcode: "22035",
  countrycode: "US",
  type: "house",
};

describe("address suggestions", () => {
  it("writes a building on one line with the state code and ZIP", () => {
    expect(toSuggestion(building)).toEqual({
      label: "12000 Government Center Parkway, Fairfax, VA 22035",
      street: "12000 Government Center Parkway",
      city: "Fairfax",
      state: "VA",
      zip: "22035",
    });
  });

  it("uses a street's own name when there is no house", () => {
    const s = toSuggestion({ name: "Oak Street", type: "street", city: "Vienna", state: "Virginia", postcode: "22180", countrycode: "US" });
    expect(s?.label).toBe("Oak Street, Vienna, VA 22180");
  });

  it("drops places outside the US and places with no ZIP", () => {
    expect(toSuggestion({ ...building, countrycode: "CA" })).toBeNull();
    expect(toSuggestion({ ...building, postcode: undefined })).toBeNull();
  });

  it("keeps the first five digits of a long ZIP", () => {
    expect(toSuggestion({ ...building, postcode: "22035-0001" })?.zip).toBe("22035");
  });

  it("reads a reply in order, without repeats, up to the limit", () => {
    const reply = { features: [{ properties: building }, { properties: building }, { properties: { ...building, housenumber: "12001" } }] };
    expect(readSuggestions(reply).map((s) => s.street)).toEqual(["12000 Government Center Parkway", "12001 Government Center Parkway"]);
    expect(readSuggestions(reply, 1)).toHaveLength(1);
    expect(readSuggestions(null)).toEqual([]);
    expect(readSuggestions({ features: "nope" })).toEqual([]);
  });

  it("keeps a typed house number when the suggestion is only a street", () => {
    const street = { label: "Armstrong Street, Fairfax, VA 22030", street: "Armstrong Street", city: "Fairfax", state: "VA", zip: "22030" };
    expect(withTypedNumber(street, "10455 Armstrong St Fairfax")).toMatchObject({
      label: "10455 Armstrong Street, Fairfax, VA 22030",
      street: "10455 Armstrong Street",
      zip: "22030",
    });
    // Nothing typed, a number already there, or a town with no street: left alone.
    expect(withTypedNumber(street, "Armstrong St")).toBe(street);
    const house = { ...street, street: "12 Armstrong Street", label: "12 Armstrong Street, Fairfax, VA 22030" };
    expect(withTypedNumber(house, "10455 Armstrong")).toBe(house);
    const town = { ...street, street: "", label: "Fairfax, VA 22030" };
    expect(withTypedNumber(town, "22030 Fairfax")).toBe(town);
  });

  it("finds a ZIP the customer typed, not the house number", () => {
    expect(zipInText("12000 Government Center Pkwy, Fairfax VA 22035")).toBe("22035");
    expect(zipInText("12 Oak St, Fairfax")).toBe("");
  });
});
