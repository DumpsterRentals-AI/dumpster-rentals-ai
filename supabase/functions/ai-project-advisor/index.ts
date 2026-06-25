type QuoteOption = {
  size_yards: number;
  min_price: number;
};

type AdvisorInput = {
  zipCode: string;
  wasteTypes: string[];
  projectType: string;
  timeline: string;
  projectNotes?: string;
  quoteOptions?: QuoteOption[];
};

type AdvisorResponse = {
  source: "openai" | "rules";
  summary: string;
  recommendedSizes: Array<{
    sizeYards: number;
    label: string;
    rationale: string;
    estimatedPrice?: number;
  }>;
  projectPlan: string[];
  disposalAlerts: string[];
  nextSteps: string[];
  confidence: "high" | "medium" | "low";
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const projectSizeHints: Record<string, number[]> = {
  cleanout: [10, 15, 20],
  remodel: [15, 20, 30],
  construction: [20, 30, 40],
  roofing: [10, 15, 20],
  yard: [10, 15, 20],
  concrete: [10, 15],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const validateInput = (input: AdvisorInput) => {
  if (!/^\d{5}$/.test(input.zipCode)) {
    return "A valid 5-digit zip code is required.";
  }

  if (!Array.isArray(input.wasteTypes) || input.wasteTypes.length === 0) {
    return "At least one waste type is required.";
  }

  return null;
};

const buildRulesAdvisor = (input: AdvisorInput): AdvisorResponse => {
  const hints = projectSizeHints[input.projectType] ?? [10, 20, 30];
  const options = input.quoteOptions ?? [];
  const priceBySize = new Map(options.map((option) => [option.size_yards, option.min_price]));
  const sizes = hints
    .filter((size) => options.length === 0 || priceBySize.has(size))
    .slice(0, 3);
  const recommendedSizes = (sizes.length ? sizes : options.map((option) => option.size_yards).slice(0, 3)).map(
    (sizeYards, index) => ({
      sizeYards,
      label: index === 0 ? `${sizeYards}-yard dumpster — best fit` : `${sizeYards}-yard dumpster`,
      rationale:
        index === 0
          ? "Best starting point for the selected project type and debris mix."
          : "Good backup option if the project scope grows or materials are bulky.",
      estimatedPrice: priceBySize.get(sizeYards),
    }),
  );

  const waste = input.wasteTypes.join(" ").toLowerCase();
  const disposalAlerts = ["Avoid hazardous materials such as paint, chemicals, batteries, tires, and asbestos."];

  if (waste.includes("concrete") || waste.includes("brick") || waste.includes("dirt") || input.projectType === "concrete") {
    disposalAlerts.unshift("Heavy debris usually needs a smaller container and strict weight-limit confirmation.");
  }

  if (input.projectType === "roofing" || waste.includes("construction")) {
    disposalAlerts.unshift("Roofing and construction loads can get heavy quickly; estimate material volume before delivery.");
  }

  return {
    source: "rules",
    summary: `For a ${input.projectType || "general"} project in ${input.zipCode}, start with ${
      recommendedSizes[0]?.label ?? "a mid-size dumpster"
    } and confirm delivery access before scheduling.`,
    recommendedSizes,
    projectPlan: [
      "Confirm the debris mix and separate restricted materials.",
      "Choose a flat placement area with truck access and overhead clearance.",
      input.timeline === "same-day"
        ? "Call support to confirm same-day dispatch before relying on online availability."
        : "Reserve the delivery window after selecting the final container size.",
      "Load heavy debris low and evenly across the container.",
    ],
    disposalAlerts,
    nextSteps: [
      "Review available live pricing for the zip code.",
      "Confirm municipal permit rules if the dumpster sits on a street or sidewalk.",
      "Share the recommendation with support to complete scheduling.",
    ],
    confidence: options.length > 0 ? "medium" : "low",
  };
};

const askOpenAI = async (input: AdvisorInput): Promise<AdvisorResponse | null> => {
  const apiKey = Deno.env.get("OPENAI_API_KEY");

  if (!apiKey) {
    return null;
  }

  const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a dumpster rental project advisor. Return only valid JSON matching this schema: {summary:string,recommendedSizes:[{sizeYards:number,label:string,rationale:string,estimatedPrice?:number}],projectPlan:string[],disposalAlerts:string[],nextSteps:string[],confidence:'high'|'medium'|'low'}. Be practical, concise, and never invent payment or confirmed booking capability.",
        },
        {
          role: "user",
          content: JSON.stringify(input),
        },
      ],
    }),
  });

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    return null;
  }

  try {
    const parsed = JSON.parse(content);
    return { ...parsed, source: "openai" };
  } catch {
    return null;
  }
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  const input = (await request.json()) as AdvisorInput;
  const validationError = validateInput(input);

  if (validationError) {
    return json({ error: validationError }, 400);
  }

  const aiAdvisor = await askOpenAI(input);

  return json(aiAdvisor ?? buildRulesAdvisor(input));
});
