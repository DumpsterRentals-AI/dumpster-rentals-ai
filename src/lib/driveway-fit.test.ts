import { describe, it, expect } from "vitest";
import {
  checkFit,
  getDims,
  largestComfortableSize,
  placementSummary,
  siteAdvice,
  DEFAULT_FACTORS,
  DUMPSTER_SIZES,
} from "./driveway-fit";
import { SIZES } from "./dumpster-sizes";

describe("checkFit", () => {
  it("fits comfortably on a long, wide driveway", () => {
    const r = checkFit(20, 40, 20);
    expect(r.status).toBe("fits");
    expect(r.spareLength).toBe(18);
    expect(r.spareWidth).toBe(12);
    expect(r.warnings).toHaveLength(0);
  });

  it("is tight when the door cannot swing open", () => {
    expect(checkFit(20, 24, 20).status).toBe("tight");
  });

  it("is tight when narrower than the truck", () => {
    expect(checkFit(10, 40, 9).status).toBe("tight");
  });

  it("does not fit when the dumpster is longer than the driveway", () => {
    const r = checkFit(20, 20, 12);
    expect(r.status).toBe("no-fit");
    expect(r.warnings[0]).toContain("2 ft longer");
  });

  it("does not fit when the dumpster is wider than the driveway", () => {
    expect(checkFit(10, 40, 7).status).toBe("no-fit");
  });
});

describe("largestComfortableSize", () => {
  it("picks the biggest size that fits without being tight", () => {
    expect(largestComfortableSize(25, 12)).toBe(15);
    expect(largestComfortableSize(21, 12)).toBe(10);
    expect(largestComfortableSize(40, 12)).toBe(40);
  });

  it("returns null when nothing fits comfortably", () => {
    expect(largestComfortableSize(15, 12)).toBeNull();
  });

  it("only looks at the sizes on offer", () => {
    // A 12 yard leaves room for the door on a 22 ft driveway. Where it can't be chosen, the 10 yard is the answer.
    expect(largestComfortableSize(22, 12)).toBe(12);
    expect(largestComfortableSize(22, 12, [10, 15, 20, 30])).toBe(10);
  });
});

describe("siteAdvice and placementSummary", () => {
  it("warns about steep slopes and overhead obstacles", () => {
    const fit = checkFit(20, 40, 12);
    const tips = siteAdvice(
      { ...DEFAULT_FACTORS, slope: "steep", overheadObstacles: true, surface: "asphalt" },
      fit,
    ).join(" ");
    expect(tips).toContain("steep slope");
    expect(tips).toContain("25 to 30 ft");
    expect(tips).toContain("plywood");
  });

  it("tells the customer to move cars when they cannot drive past", () => {
    const fit = checkFit(20, 40, 12);
    const tips = siteAdvice({ ...DEFAULT_FACTORS, needGarageAccess: true }, fit).join(" ");
    expect(tips).toContain("Park the cars");
  });

  it("builds a driver-readable summary", () => {
    const s = placementSummary(20, 40, 12, { ...DEFAULT_FACTORS, side: "left", hoa: true });
    expect(s).toContain("40 ft long x 12 ft wide");
    expect(s).toContain("left side");
    expect(s).toContain("HOA");
  });
});

describe("shared size data", () => {
  it("uses the same dimensions as the shared size file", () => {
    expect(DUMPSTER_SIZES).toEqual([10, 12, 15, 20, 30, 40]);
    for (const size of SIZES) {
      expect(getDims(size.yd)).toEqual({ length: size.length, width: size.width, height: size.height });
    }
    expect(getDims(10).length).toBe(12);
    expect(getDims(20).height).toBe(4);
  });
});

describe("street and yard placement", () => {
  it("gives permit guidance for the chosen area on the street", () => {
    const fit = checkFit(20, 40, 12);
    const tips = siteAdvice({ ...DEFAULT_FACTORS, spot: "street", permitArea: "arlington" }, fit).join(" ");
    expect(tips).toContain("usually needs a permit");
    expect(tips).toContain("Arlington County");
    expect(tips).not.toContain("Concrete handles the weight");
  });

  it("warns about soft ground in a yard", () => {
    const fit = checkFit(20, 40, 12);
    expect(siteAdvice({ ...DEFAULT_FACTORS, spot: "yard" }, fit).join(" ")).toContain("Soft ground");
  });

  it("flags walk-in loading when the door cannot swing open", () => {
    const tight = checkFit(20, 24, 20);
    expect(siteAdvice({ ...DEFAULT_FACTORS, walkInLoading: true }, tight).join(" ")).toContain(
      "load over the sides",
    );
    const roomy = checkFit(20, 40, 20);
    expect(siteAdvice({ ...DEFAULT_FACTORS, walkInLoading: true }, roomy).join(" ")).toContain(
      "8 ft of clear space",
    );
  });

  it("summarises street placement without driveway measurements", () => {
    const s = placementSummary(15, 40, 12, {
      ...DEFAULT_FACTORS,
      spot: "street",
      permitArea: "fairfax",
      sharedAccess: true,
    });
    expect(s).toContain("15-yd dumpster. Place on the street");
    expect(s).toContain("Fairfax County");
    expect(s).toContain("shared driveway");
    expect(s).not.toContain("ft long x");
  });
});
