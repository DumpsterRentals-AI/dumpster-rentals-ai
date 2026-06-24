import { describe, it, expect } from "vitest";
import { buildFallbackAdvisor } from "@/lib/aiAdvisor";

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
