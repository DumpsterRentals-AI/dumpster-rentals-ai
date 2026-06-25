import { describe, it, expect } from "vitest";
import { buildFallbackAdvisor } from "@/lib/aiAdvisor";
import { buildCheckoutRequestMessage, isCheckoutRequestReady } from "@/lib/checkoutRequest";

describe("buildFallbackAdvisor", () => {
  it("recommends matching live quote sizes with prices", () => {
    const advisor = buildFallbackAdvisor({
      zipCode: "20176",
      wasteTypes: ["General Waste"],
      projectType: "cleanout",
      timeline: "this-week",
      quoteOptions: [
        { size_yards: 10, min_price: 395 },
        { size_yards: 20, min_price: 525 },
      ],
    });

    expect(advisor.recommendedSizes[0]).toMatchObject({
      sizeYards: 10,
      estimatedPrice: 395,
    });
    expect(advisor.confidence).toBe("medium");
  });

  it("adds heavy-debris alerts for concrete projects", () => {
    const advisor = buildFallbackAdvisor({
      zipCode: "20176",
      wasteTypes: ["Concrete/Brick"],
      projectType: "concrete",
      timeline: "flexible",
    });

    expect(advisor.disposalAlerts[0]).toContain("Heavy debris");
    expect(advisor.confidence).toBe("low");
  });
});

describe("checkout request helpers", () => {
  const request = {
    customerName: "Alex Customer",
    customerEmail: "alex@example.com",
    customerPhone: "5551234567",
    address: "123 Main Street",
    deliveryDate: "2026-07-01",
    placementNotes: "Driveway placement",
    zipCode: "20176",
    wasteTypes: ["General Waste"],
    sizeYards: 20,
    quotedPrice: 525,
    projectType: "checkout-request",
  };

  it("builds a readable checkout handoff message", () => {
    const message = buildCheckoutRequestMessage(request);

    expect(message).toContain("Checkout request");
    expect(message).toContain("20-yard dumpster");
    expect(message).toContain("$525 starting price");
  });

  it("validates required checkout fields", () => {
    expect(isCheckoutRequestReady(request)).toBe(true);
    expect(isCheckoutRequestReady({ ...request, customerEmail: "bad-email" })).toBe(false);
  });
});
