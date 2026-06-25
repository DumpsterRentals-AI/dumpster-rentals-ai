export type QuoteOption = {
  size_yards: number;
  min_price: number;
};

export type AdvisorInput = {
  zipCode: string;
  wasteTypes: string[];
  projectType: string;
  timeline: string;
  projectNotes?: string;
  quoteOptions?: QuoteOption[];
};

export type RecommendedSize = {
  sizeYards: number;
  label: string;
  rationale: string;
  estimatedPrice?: number;
};

export type AdvisorResponse = {
  source: "openai" | "rules" | "offline";
  summary: string;
  recommendedSizes: RecommendedSize[];
  projectPlan: string[];
  disposalAlerts: string[];
  nextSteps: string[];
  confidence: "high" | "medium" | "low";
};

const projectSizeHints: Record<string, number[]> = {
  cleanout: [10, 15, 20],
  remodel: [15, 20, 30],
  construction: [20, 30, 40],
  roofing: [10, 15, 20],
  yard: [10, 15, 20],
  concrete: [10, 15],
};

const labelForSize = (sizeYards: number) => `${sizeYards}-yard dumpster`;

const chooseFallbackSizes = (input: AdvisorInput): RecommendedSize[] => {
  const hints = projectSizeHints[input.projectType] ?? [10, 20, 30];
  const options = input.quoteOptions ?? [];
  const bySize = new Map(options.map((option) => [option.size_yards, option.min_price]));

  const availableHints = hints.filter((size) => options.length === 0 || bySize.has(size));
  const candidateSizes = (availableHints.length > 0 ? availableHints : options.map((option) => option.size_yards)).slice(0, 3);

  return candidateSizes.map((sizeYards, index) => ({
    sizeYards,
    label: index === 0 ? `${labelForSize(sizeYards)} — best fit` : labelForSize(sizeYards),
    rationale:
      index === 0
        ? "Matches the project category and keeps disposal capacity practical without jumping to an oversized container."
        : "Useful if the project scope grows, materials are bulky, or you want fewer swap-outs.",
    estimatedPrice: bySize.get(sizeYards),
  }));
};

const buildDisposalAlerts = (input: AdvisorInput): string[] => {
  const waste = input.wasteTypes.join(" ").toLowerCase();
  const alerts = [
    "Keep paint, batteries, tires, chemicals, and asbestos out of the dumpster unless a local hauler confirms acceptance.",
  ];

  if (waste.includes("concrete") || waste.includes("brick") || waste.includes("dirt") || input.projectType === "concrete") {
    alerts.unshift("Heavy debris usually requires a smaller container and strict weight limits; confirm tonnage before delivery.");
  }

  if (input.projectType === "roofing" || waste.includes("construction")) {
    alerts.unshift("Roofing and construction debris can be dense; estimate squares or cubic yards before selecting a size.");
  }

  if (input.projectType === "yard" || waste.includes("yard")) {
    alerts.unshift("Yard waste rules vary by municipality; keep brush, logs, and mixed debris separated when possible.");
  }

  return alerts;
};

export const buildFallbackAdvisor = (input: AdvisorInput): AdvisorResponse => {
  const recommendedSizes = chooseFallbackSizes(input);
  const primary = recommendedSizes[0]?.label ?? "a mid-size dumpster";
  const hasLivePricing = recommendedSizes.some((size) => typeof size.estimatedPrice === "number");

  return {
    source: "rules",
    summary: `Based on a ${input.projectType || "general"} project in ${input.zipCode}, start with ${primary} and confirm placement access before scheduling.`,
    recommendedSizes,
    projectPlan: [
      "Confirm the debris mix and remove prohibited materials before loading.",
      "Pick a flat placement area with at least 60 feet of truck approach clearance.",
      input.timeline === "same-day"
        ? "Call to confirm same-day availability before relying on the online quote."
        : "Reserve the delivery window after choosing the dumpster size.",
      "Photograph the load area before delivery and keep heavy materials distributed evenly.",
    ],
    disposalAlerts: buildDisposalAlerts(input),
    nextSteps: [
      hasLivePricing ? "Review the live price range shown above." : "Run the zip-code quote lookup to pull live local pricing.",
      "Use the AI recommendation as sizing guidance, then confirm final disposal rules with the hauler.",
      "Call or send the quote details to support to complete scheduling.",
    ],
    confidence: hasLivePricing && input.wasteTypes.length > 0 ? "medium" : "low",
  };
};
