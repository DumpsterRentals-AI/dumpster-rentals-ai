import { describe, it, expect } from "vitest";
import { addDays, buildCalendar, parseDay } from "./calendar";
import { readEstimate, readItems } from "./ai";
import { RESTRICTED_ITEMS, flagsForNames, restrictedById } from "./restricted";

describe("calendar file", () => {
  const now = new Date(Date.UTC(2026, 11, 19, 5, 30, 0));

  it("parses a day without shifting time zones", () => {
    const d = parseDay("2026-12-24");
    expect(d && [d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 24]);
    expect(parseDay("soon")).toBeNull();
    const next = addDays(new Date(2026, 11, 28), 10);
    expect([next.getFullYear(), next.getMonth(), next.getDate()]).toEqual([2027, 0, 7]);
  });

  it("writes an all-day delivery and pickup with reminders", () => {
    const ics = buildCalendar({
      deliveryDay: "2026-12-28",
      rentalDays: 10,
      sizeName: "20 yard",
      spot: "driveway",
      orderNumber: "DRA-1042",
      now,
    });
    expect(ics).not.toBeNull();
    const lines = (ics as string).split("\r\n");
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines[lines.length - 1]).toBe("END:VCALENDAR");
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(2);
    expect(lines).toContain("DTSTART;VALUE=DATE:20261228");
    expect(lines).toContain("DTEND;VALUE=DATE:20261229");
    expect(lines).toContain("DTSTART;VALUE=DATE:20270107");
    expect(lines).toContain("SUMMARY:Dumpster delivery (20 yard)");
    expect(lines).toContain("SUMMARY:Dumpster pickup planned (20 yard)");
    expect(lines).toContain("DTSTAMP:20261219T053000Z");
    expect(lines.filter((l) => l === "TRIGGER:-PT12H")).toHaveLength(2);
    expect(ics).toContain("Clear the driveway and lay plywood down before the truck arrives. Order DRA-1042.");
  });

  it("escapes commas and returns null without a valid day", () => {
    const ics = buildCalendar({ deliveryDay: "2026-12-28", rentalDays: 7, sizeName: "10 yard, heavy", now });
    expect(ics).toContain("SUMMARY:Dumpster delivery (10 yard\\, heavy)");
    expect(buildCalendar({ deliveryDay: "", rentalDays: 7, sizeName: "10 yard" })).toBeNull();
  });
});

describe("AI response readers", () => {
  it("accepts a well-formed estimate and clamps it", () => {
    expect(
      readEstimate({ cubicYards: 9000, tons: 3, heavy: true, items: ["a", "b"], summary: "Roof tear-off" }),
    ).toEqual({ cubicYards: 400, tons: 3, heavy: true, items: ["a", "b"], summary: "Roof tear-off" });
  });

  it("rejects errors, zero estimates and junk so the page falls back", () => {
    expect(readEstimate({ error: "AI estimate is not set up." })).toBeNull();
    expect(readEstimate({ cubicYards: 0, tons: 0 })).toBeNull();
    expect(readEstimate(null)).toBeNull();
    expect(readEstimate("nope")).toBeNull();
  });

  it("reads sized items and rejects an empty list", () => {
    const items = readItems({
      items: [{ name: "IKEA Kivik sofa", quantity: 1, lengthIn: 90, widthIn: 37, heightIn: 33, pounds: 150, kind: "couch" }],
    });
    expect(items).toEqual([
      { name: "IKEA Kivik sofa", quantity: 1, dims: [90, 37, 33], pounds: 150, kind: "couch", source: "AI estimate" },
    ]);
    expect(readItems({ items: [] })).toBeNull();
    expect(readItems({ error: "x" })).toBeNull();
  });
});

describe("restricted items", () => {
  it("has unique ids and no dollar figures", () => {
    expect(new Set(RESTRICTED_ITEMS.map((i) => i.id)).size).toBe(RESTRICTED_ITEMS.length);
    for (const item of RESTRICTED_ITEMS) expect(item.note, item.id).not.toMatch(/\$\d/);
  });

  it("looks items up in list order", () => {
    expect(restrictedById(["tires", "mattress"]).map((i) => i.id)).toEqual(["mattress", "tires"]);
  });

  it("spots listed items that need a word with us", () => {
    expect(flagsForNames(["Couch", "Large mattress", "70 inch TV", "Fridge"])).toEqual(["mattress", "fridge", "ewaste"]);
    expect(flagsForNames(["Couch", "Desk", "Tack board"])).toEqual([]);
  });
});
