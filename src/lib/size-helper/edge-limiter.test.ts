import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rateLimiter, readJson } from "../../../supabase/functions/_shared/http";

/** A request as the limiter sees it: only the caller address header matters. */
const from = (address: string) => ({ headers: new Headers({ "x-forwarded-for": address }) }) as Request;

describe("edge function rate limiter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("limits one caller per minute", () => {
    const allow = rateLimiter(3, 100);
    expect([1, 2, 3, 4].map(() => allow(from("203.0.113.5")))).toEqual([true, true, true, false]);
    expect(allow(from("203.0.113.6"))).toBe(true);
  });

  it("uses the first address in a forwarded list", () => {
    const allow = rateLimiter(1, 100);
    expect(allow(from("203.0.113.5, 10.0.0.1"))).toBe(true);
    expect(allow(from("203.0.113.5, 10.0.0.2"))).toBe(false);
  });

  it("does not hand out more calls to a client that sends a new address each time", () => {
    const allow = rateLimiter(5, 20);
    const results = Array.from({ length: 200 }, (_, i) => allow(from(`198.51.100.${i}`)));
    expect(results.filter(Boolean)).toHaveLength(20);
    expect(results.slice(20).some(Boolean)).toBe(false);
  });

  it("keeps a busy caller limited while thousands of other addresses arrive", () => {
    const allow = rateLimiter(2, 1_000_000);
    expect(allow(from("203.0.113.5"))).toBe(true);
    expect(allow(from("203.0.113.5"))).toBe(true);
    for (let i = 0; i < 6000; i++) allow(from(`flood-${i}`));
    expect(allow(from("203.0.113.5"))).toBe(false);
  });

  it("opens up again once the minute has passed", () => {
    const allow = rateLimiter(1, 2);
    expect(allow(from("a"))).toBe(true);
    expect(allow(from("b"))).toBe(true);
    expect(allow(from("c"))).toBe(false);
    vi.advanceTimersByTime(60_001);
    expect(allow(from("a"))).toBe(true);
  });
});

describe("readJson", () => {
  const post = (body: string, headers: Record<string, string> = {}) =>
    new Request("https://example.test/fn", { method: "POST", body, headers });

  it("reads a small JSON object", async () => {
    expect(await readJson(post('{"text":"a couch"}'), 100)).toEqual({ text: "a couch" });
  });

  it("refuses a body over the limit", async () => {
    expect(await readJson(post(JSON.stringify({ text: "x".repeat(200) })), 100)).toBeNull();
  });

  it("refuses an upload that declares itself too big without reading it", async () => {
    const req = { headers: new Headers({ "content-length": "5000000" }), text: vi.fn() } as unknown as Request;
    expect(await readJson(req, 1000)).toBeNull();
    expect(req.text).not.toHaveBeenCalled();
  });

  it("refuses text that is not JSON", async () => {
    expect(await readJson(post("not json"), 100)).toBeNull();
  });
});
