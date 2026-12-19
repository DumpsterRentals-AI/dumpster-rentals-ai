import { describe, expect, it } from "vitest";
import { DEFAULT_FACTORS } from "@/lib/driveway-fit";
import {
  compassAxis,
  feetBetween,
  footprintCorners,
  footprintPixels,
  mapPlacementSummary,
  metersPerPixel,
  moveByFeet,
  normalizeHeading,
  parsePlacementQuery,
  placementQuery,
} from "@/lib/map-placement";

// A house in Leesburg, VA, near enough.
const home = { lat: 39.1157, lng: -77.5636 };

describe("map scale", () => {
  it("matches the published web map scale at the equator", () => {
    // Zoom 0 shows the whole 40,075 km equator across one 256 px tile.
    expect(metersPerPixel(0, 0)).toBeCloseTo(156543.03, 1);
    expect(metersPerPixel(0, 20)).toBeCloseTo(0.1493, 4);
  });

  it("shows more ground per pixel the closer you are to the equator", () => {
    expect(metersPerPixel(home.lat, 20)).toBeLessThan(metersPerPixel(0, 20));
    expect(metersPerPixel(home.lat, 20)).toBeCloseTo(0.1493 * Math.cos((home.lat * Math.PI) / 180), 4);
  });

  it("draws the dumpster to scale and doubles it with each zoom step", () => {
    const at20 = footprintPixels(20, home.lat, 20);
    const at21 = footprintPixels(20, home.lat, 21);
    // A 20 yard is 22 ft by 8 ft: 6.7 m by 2.4 m at about 0.116 m a pixel.
    expect(at20.length).toBeCloseTo(57.9, 0);
    expect(at20.width).toBeCloseTo(21.0, 0);
    expect(at21.length).toBeCloseTo(at20.length * 2, 5);
    expect(at20.length / at20.width).toBeCloseTo(22 / 8, 5);
  });
});

describe("moving and measuring", () => {
  it("moves a point by the distance asked for", () => {
    expect(feetBetween(home, moveByFeet(home, 30, 0))).toBeCloseTo(30, 1);
    expect(feetBetween(home, moveByFeet(home, 0, 30))).toBeCloseTo(30, 1);
    expect(feetBetween(home, moveByFeet(home, 30, 40))).toBeCloseTo(50, 1);
  });

  it("goes the right way", () => {
    expect(moveByFeet(home, 10, 0).lat).toBeGreaterThan(home.lat);
    expect(moveByFeet(home, -10, 0).lat).toBeLessThan(home.lat);
    expect(moveByFeet(home, 0, 10).lng).toBeGreaterThan(home.lng);
  });
});

describe("footprint corners", () => {
  it("has the dumpster's real side lengths at any turn", () => {
    for (const heading of [0, 30, 45, 90, 135, 175]) {
      const c = footprintCorners({ ...home, heading }, 20);
      expect(feetBetween(c[0], c[1])).toBeCloseTo(8, 1);
      expect(feetBetween(c[1], c[2])).toBeCloseTo(22, 1);
      expect(feetBetween(c[2], c[3])).toBeCloseTo(8, 1);
      expect(feetBetween(c[3], c[0])).toBeCloseTo(22, 1);
      // Square corners: both diagonals are the same length.
      expect(feetBetween(c[0], c[2])).toBeCloseTo(feetBetween(c[1], c[3]), 1);
    }
  });

  it("runs north to south at heading 0 and east to west at 90", () => {
    const north = footprintCorners({ ...home, heading: 0 }, 20);
    const lats = north.map((p) => p.lat);
    const lngs = north.map((p) => p.lng);
    const tall = feetBetween({ lat: Math.min(...lats), lng: home.lng }, { lat: Math.max(...lats), lng: home.lng });
    const wide = feetBetween({ lat: home.lat, lng: Math.min(...lngs) }, { lat: home.lat, lng: Math.max(...lngs) });
    expect(tall).toBeCloseTo(22, 1);
    expect(wide).toBeCloseTo(8, 1);

    const east = footprintCorners({ ...home, heading: 90 }, 20);
    const eLats = east.map((p) => p.lat);
    expect(feetBetween({ lat: Math.min(...eLats), lng: home.lng }, { lat: Math.max(...eLats), lng: home.lng })).toBeCloseTo(8, 1);
  });

  it("stays centered on the spot", () => {
    const c = footprintCorners({ ...home, heading: 60 }, 15);
    expect(c.reduce((s, p) => s + p.lat, 0) / 4).toBeCloseTo(home.lat, 7);
    expect(c.reduce((s, p) => s + p.lng, 0) / 4).toBeCloseTo(home.lng, 7);
  });
});

describe("headings", () => {
  it("keeps headings between 0 and 179", () => {
    expect(normalizeHeading(0)).toBe(0);
    expect(normalizeHeading(180)).toBe(0);
    expect(normalizeHeading(270)).toBe(90);
    expect(normalizeHeading(-45)).toBe(135);
    expect(normalizeHeading(44.6)).toBe(45);
  });

  it("names the direction the long side runs", () => {
    expect(compassAxis(0)).toBe("north to south");
    expect(compassAxis(40)).toBe("northeast to southwest");
    expect(compassAxis(90)).toBe("east to west");
    expect(compassAxis(140)).toBe("northwest to southeast");
    expect(compassAxis(175)).toBe("north to south");
  });
});

describe("placement links", () => {
  it("round-trips a placement", () => {
    const query = placementQuery({ lat: 39.1157123, lng: -77.5636456, heading: 45 }, 15);
    expect(query).toBe("at=39.115712,-77.563646&turn=45&size=15");
    expect(parsePlacementQuery(`?${query}`)).toEqual({
      placement: { lat: 39.115712, lng: -77.563646, heading: 45 },
      sizeYards: 15,
    });
  });

  it("refuses links without a real point", () => {
    expect(parsePlacementQuery("")).toBeNull();
    expect(parsePlacementQuery("?at=abc,def")).toBeNull();
    expect(parsePlacementQuery("?at=0,0")).toBeNull();
    expect(parsePlacementQuery("?at=95,10")).toBeNull();
    expect(parsePlacementQuery("?at=39.1")).toBeNull();
  });

  it("falls back to a real size and a sane turn", () => {
    expect(parsePlacementQuery("?at=39.1,-77.5&turn=400&size=17")).toEqual({
      placement: { lat: 39.1, lng: -77.5, heading: 40 },
      sizeYards: 20,
    });
  });
});

describe("order note", () => {
  const placed = { lat: 39.1157123, lng: -77.5636456, heading: 90 };

  it("gives the driver the point, the direction and a link", () => {
    expect(mapPlacementSummary(15, placed, DEFAULT_FACTORS, "https://example.com/")).toBe(
      "15-yd dumpster. Spot marked on the satellite view, on the driveway (concrete); long side runs east to west; " +
        "at 39.115712, -77.563646. See the spot: https://example.com/placement?at=39.115712,-77.563646&turn=90&size=15",
    );
  });

  it("adds the permit area and the ticked boxes", () => {
    const note = mapPlacementSummary(
      20,
      placed,
      { ...DEFAULT_FACTORS, spot: "street", permitArea: "arlington", overheadObstacles: true, hoa: true },
      "https://example.com",
    );
    expect(note).toContain("on the street");
    expect(note).toContain("permit area: Arlington County");
    expect(note).toContain("overhead wires/branches nearby; HOA or condo rules apply.");
  });

  it("still says where it goes when no spot was marked", () => {
    expect(mapPlacementSummary(10, null, { ...DEFAULT_FACTORS, spot: "yard" }, "https://example.com")).toBe(
      "10-yd dumpster. Place in the yard or lot (off pavement).",
    );
  });

  it("names the driveway surface and any slope", () => {
    expect(
      mapPlacementSummary(15, null, { ...DEFAULT_FACTORS, surface: "asphalt", slope: "slight" }, "https://example.com"),
    ).toBe("15-yd dumpster. Place on the driveway (asphalt / blacktop); slight slope.");
  });

  it("leaves the permit area out when the dumpster is not on the street", () => {
    const note = mapPlacementSummary(10, null, { ...DEFAULT_FACTORS, permitArea: "fairfax" }, "https://example.com");
    expect(note).not.toContain("permit area");
  });
});
