import { describe, it, expect } from "vitest";
import {
  PROJECTS,
  assess,
  defaultArgs,
  formatAmount,
  getProject,
  guessEstimate,
  guessProject,
  pickSize,
} from "./projects";

describe("project calculators", () => {
  it("gives every project a positive estimate from its starting values", () => {
    for (const project of PROJECTS) {
      const e = project.calc(defaultArgs(project));
      expect(e.volume, project.key).toBeGreaterThan(0);
      expect(e.tons, project.key).toBeGreaterThan(0);
    }
  });

  it("matches the worked figures", () => {
    expect(getProject("kitchen").calc({ scale: 1 })).toEqual({ volume: 11, tons: 1.8 });
    const roof = getProject("roof").calc({ sq: 30, layers: 1 });
    expect(roof.volume).toBeCloseTo(36);
    expect(roof.tons).toBeCloseTo(7.5);
    const garage = getProject("garage").calc({ scale: 1, clut: 1 });
    expect(garage.volume).toBeCloseTo(14.4);
    expect(garage.tons).toBeCloseTo(1.5);
    const concrete = getProject("concrete").calc({ sqft: 200, in: 4 });
    expect(concrete.heavy).toBe(true);
    expect(concrete.volume).toBeCloseTo(3.457, 2);
    expect(concrete.tons).toBeCloseTo(4.938, 2);
  });

  it("keeps out-of-range choices inside the list", () => {
    expect(getProject("bath").calc({ scale: 9 }).volume).toBe(8);
    expect(getProject("bath").calc({ scale: -1 }).volume).toBe(3);
  });
});

describe("pickSize", () => {
  it("picks the smallest size with 15% headroom", () => {
    expect(pickSize(8, 1)).toMatchObject({ count: 1, size: { yd: 10 } });
    // 9 yards needs 10.35 with headroom, so it moves up to a 15.
    expect(pickSize(9, 1)).toMatchObject({ count: 1, size: { yd: 15 } });
    expect(pickSize(17, 2)).toMatchObject({ count: 1, size: { yd: 20 } });
    expect(pickSize(30, 4)).toMatchObject({ count: 1, size: { yd: 40 } });
  });

  it("uses more than one 40 yard for very large loads", () => {
    expect(pickSize(60, 8)).toMatchObject({ count: 2, size: { yd: 40 } });
  });

  it("puts heavy debris in 10 yard dumpsters, counted by volume or weight", () => {
    expect(pickSize(3.5, 4.9, true)).toMatchObject({ count: 3, size: { yd: 10 } });
    expect(pickSize(25, 2, true)).toMatchObject({ count: 3, size: { yd: 10 } });
    expect(pickSize(1, 0.5, true)).toMatchObject({ count: 1, size: { yd: 10 } });
  });

  it("never goes below the size bulky pieces need", () => {
    expect(pickSize(4, 0.5, false, 20)).toMatchObject({ count: 1, size: { yd: 20 } });
    expect(pickSize(25, 0.5, false, 20)).toMatchObject({ count: 1, size: { yd: 30 } });
  });
});

describe("assess", () => {
  it("calls a comfortable load a good fit", () => {
    const a = assess({ volume: 11, tons: 1.8 });
    expect(a.size.yd).toBe(15);
    expect(a.badge).toBe("Good fit");
    expect(a.level).toBe("ok");
    expect(a.fill).toBeCloseTo(11 / 15);
    expect(a.name).toBe("15 yard");
    expect(a.headline).toBe("A 15 yard fits");
    expect(a.note).toBeNull();
  });

  it("warns when a smaller size is compared and overflows", () => {
    const a = assess({ volume: 11, tons: 1.8 }, { compareYards: 10 });
    expect(a.isRecommended).toBe(false);
    expect(a.badge).toBe("Too small");
    expect(a.level).toBe("bad");
    expect(a.reason).toBe("This load would overflow it.");
  });

  it("says when a bigger size is more than needed", () => {
    const a = assess({ volume: 11, tons: 1.8 }, { compareYards: 30 });
    expect(a.badge).toBe("More than needed");
    expect(a.reason).toBe("A 15 yard should do it.");
  });

  it("flags a tight fit above 92% full", () => {
    const a = assess({ volume: 17, tons: 2 }, { adjust: 1.15 });
    // 19.55 yards needs a 30 with headroom; compare the 20 to see the tight fit.
    expect(a.size.yd).toBe(30);
    expect(assess({ volume: 17, tons: 2 }, { adjust: 1.15, compareYards: 20 }).badge).toBe("Tight fit");
  });

  it("flags weight before volume for dense loads", () => {
    const a = assess({ volume: 8, tons: 3 });
    expect(a.size.yd).toBe(10);
    expect(a.badge).toBe("Check weight");
    expect(a.level).toBe("warn");
    expect(a.note).toContain("1–2 tons");
  });

  it("keeps heavy debris in 10 yard dumpsters and blocks comparing", () => {
    const a = assess({ volume: 3.46, tons: 4.94, heavy: true }, { compareYards: 30 });
    expect(a.size.yd).toBe(10);
    expect(a.count).toBe(3);
    expect(a.canCompare).toBe(false);
    expect(a.name).toBe("3 × 10 yard");
    expect(a.note).toContain("one material at a time");
  });

  it("scales the load with the adjust slider", () => {
    expect(assess({ volume: 10, tons: 1 }, { adjust: 2 }).volume).toBe(20);
    expect(assess({ volume: 10, tons: 1 }, { adjust: 0.5 }).size.yd).toBe(10);
  });
});

describe("guessProject", () => {
  it("reads a concrete patio with its size", () => {
    expect(guessProject("Removing a 15x20 concrete patio")).toEqual({
      project: "concrete",
      args: { sqft: 300, in: 4 },
    });
  });

  it("reads a roof in squares and layers", () => {
    expect(guessProject("Tearing off 30 squares of shingles, two layers")).toEqual({
      project: "roof",
      args: { sq: 30, layers: 1 },
    });
  });

  it("reads a house cleanout by bedrooms", () => {
    expect(guessProject("Clearing out my mom's 3 bedroom house")).toEqual({
      project: "house",
      args: { sqft: 2200, clut: 1 },
    });
  });

  it("reads bathrooms, garages and yards", () => {
    expect(guessProject("Gutting a 1950s bathroom, cast iron tub and tile").project).toBe("bath");
    expect(guessProject("packed three car garage")).toEqual({ project: "garage", args: { scale: 2, clut: 1 } });
    expect(guessProject("clearing brush from the whole lot").project).toBe("yard");
  });

  it("falls back to decluttering by rooms", () => {
    expect(guessProject("getting rid of stuff from 6 rooms")).toEqual({ project: "move", args: { rooms: 6 } });
    expect(guessProject("just some stuff").args.rooms).toBe(4);
  });

  it("turns words straight into an estimate", () => {
    const { project, estimate } = guessEstimate("Tearing off 30 squares of shingles, two layers");
    expect(project.name).toBe("Roof tear-off");
    expect(estimate.volume).toBeCloseTo(36);
  });
});

describe("formatAmount", () => {
  it("shows one decimal under ten and whole numbers above", () => {
    expect(formatAmount(4.46)).toBe("4.5");
    expect(formatAmount(12.4)).toBe("12");
  });
});
