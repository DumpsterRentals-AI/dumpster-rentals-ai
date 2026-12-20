/**
 * Size helper maths: turn a project into a debris estimate, then into a
 * dumpster size. Volumes and weights are typical industry figures and are a
 * guide only. No prices here: those come from Supabase.
 */
import { HELPER_SIZES, LARGEST_SIZE, SMALLEST_SIZE, type DumpsterSize } from "@/lib/dumpster-sizes";
import type { ListedItem } from "@/lib/size-helper/items";

export type Estimate = {
  /** Loose debris volume in cubic yards. */
  volume: number;
  /** Debris weight in US tons. */
  tons: number;
  /** Dense material (concrete, dirt, brick): must go in the smallest size. */
  heavy?: boolean;
  /** Smallest size that bulky pieces physically fit in, from the item list. */
  minYards?: number;
  /** The listed items behind this estimate, when it came from an item list. */
  list?: ListedItem[];
};

type SegField = { id: string; type: "choice"; label: string; options: string[]; initial: number };
type NumField = { id: string; type: "number"; label: string; hint?: string; initial: number };
export type ProjectField = SegField | NumField;
export type ProjectArgs = Record<string, number>;

export type Project = {
  key: ProjectKey;
  name: string;
  short: string;
  fields: ProjectField[];
  calc: (a: ProjectArgs) => Estimate;
};

export type ProjectKey =
  | "kitchen"
  | "bath"
  | "roof"
  | "garage"
  | "house"
  | "floor"
  | "deck"
  | "yard"
  | "concrete"
  | "move";

const at = (list: number[], i: number) => list[Math.min(list.length - 1, Math.max(0, Math.round(i) || 0))];

export const PROJECTS: Project[] = [
  {
    key: "kitchen",
    name: "Kitchen remodel",
    short: "Kitchen",
    fields: [{ id: "scale", type: "choice", label: "Kitchen size", options: ["Small", "Medium", "Large"], initial: 1 }],
    calc: (a) => ({ volume: at([7, 11, 17], a.scale), tons: at([1.2, 1.8, 2.6], a.scale) }),
  },
  {
    key: "bath",
    name: "Bathroom remodel",
    short: "Bathroom",
    fields: [
      { id: "scale", type: "choice", label: "Bathroom size", options: ["Half bath", "Full bath", "Primary bath"], initial: 1 },
    ],
    calc: (a) => ({ volume: at([3, 5, 8], a.scale), tons: at([0.8, 1.3, 2], a.scale) }),
  },
  {
    key: "roof",
    name: "Roof tear-off",
    short: "Roof",
    fields: [
      {
        id: "sq",
        type: "number",
        label: "Roof area in squares",
        hint: "1 square = 100 sq ft. A 2,000 sq ft roof is 20 squares.",
        initial: 25,
      },
      { id: "layers", type: "choice", label: "Layers of shingles", options: ["1 layer", "2 layers", "3 layers"], initial: 0 },
    ],
    calc: (a) => ({ volume: a.sq * (a.layers + 1) * 0.6, tons: a.sq * (a.layers + 1) * 0.125 }),
  },
  {
    key: "garage",
    name: "Garage cleanout",
    short: "Garage",
    fields: [
      { id: "scale", type: "choice", label: "Garage size", options: ["1 car", "2 car", "3 car"], initial: 1 },
      { id: "clut", type: "choice", label: "How full is it?", options: ["Light", "Packed"], initial: 0 },
    ],
    calc: (a) => ({
      volume: at([5, 9, 13], a.scale) * (a.clut ? 1.6 : 1),
      tons: at([0.6, 1, 1.5], a.scale) * (a.clut ? 1.5 : 1),
    }),
  },
  {
    key: "house",
    name: "Home cleanout",
    short: "Cleanout",
    fields: [
      { id: "sqft", type: "number", label: "Home size in sq ft", initial: 1800 },
      { id: "clut", type: "choice", label: "How much stuff?", options: ["Light", "Average", "Heavy"], initial: 1 },
    ],
    calc: (a) => ({
      volume: (a.sqft / 1000) * at([7, 13, 22], a.clut),
      tons: (a.sqft / 1000) * at([1, 1.8, 3], a.clut),
    }),
  },
  {
    key: "floor",
    name: "Flooring removal",
    short: "Flooring",
    fields: [
      { id: "sqft", type: "number", label: "Floor area in sq ft", initial: 500 },
      { id: "mat", type: "choice", label: "Material", options: ["Carpet", "Wood / laminate", "Tile"], initial: 0 },
    ],
    calc: (a) => ({
      volume: a.sqft * at([0.006, 0.007, 0.005], a.mat),
      tons: a.sqft * at([0.0015, 0.0025, 0.004], a.mat),
    }),
  },
  {
    key: "deck",
    name: "Deck removal",
    short: "Deck",
    fields: [
      { id: "sqft", type: "number", label: "Deck size in sq ft", hint: "A 12 × 20 ft deck is 240 sq ft.", initial: 300 },
    ],
    calc: (a) => ({ volume: a.sqft * 0.04, tons: a.sqft * 0.006 }),
  },
  {
    key: "yard",
    name: "Yard cleanup",
    short: "Yard",
    fields: [{ id: "scale", type: "choice", label: "Job size", options: ["Small", "Medium", "Large"], initial: 1 }],
    calc: (a) => ({ volume: at([5, 10, 18], a.scale), tons: at([0.6, 1.2, 2.2], a.scale) }),
  },
  {
    key: "concrete",
    name: "Concrete or dirt",
    short: "Concrete",
    fields: [
      { id: "sqft", type: "number", label: "Area in sq ft", initial: 200 },
      { id: "in", type: "number", label: "Thickness in inches", initial: 4 },
    ],
    calc: (a) => {
      // Solid cubic yards, then 1.4x for broken-up volume and about 2 tons per solid yard.
      const solid = (a.sqft * (a.in / 12)) / 27;
      return { volume: solid * 1.4, tons: solid * 2, heavy: true };
    },
  },
  {
    key: "move",
    name: "Moving or decluttering",
    short: "Moving",
    fields: [{ id: "rooms", type: "number", label: "Rooms to clear", initial: 4 }],
    calc: (a) => ({ volume: a.rooms * 2.5, tons: a.rooms * 0.35 }),
  },
];

export function getProject(key: string): Project {
  return PROJECTS.find((p) => p.key === key) ?? PROJECTS[0];
}

/** Starting values for a project's questions. */
export function defaultArgs(project: Project): ProjectArgs {
  return Object.fromEntries(project.fields.map((f) => [f.id, f.initial]));
}

/** Sensible +/- step for a number field, based on its starting value. */
export function stepFor(field: NumField): number {
  return field.initial >= 500 ? 100 : field.initial >= 100 ? 25 : field.initial >= 20 ? 5 : 1;
}

export type SizePick = { size: DumpsterSize; count: number };

/** Room kept spare so the load stays below the rim. */
const HEADROOM = 1.15;

/**
 * Choose a dumpster for a load.
 * - Normal debris: the smallest size with 15% headroom; more than one 40 yard if it won't fit in one.
 * - Bulky item lists: never smaller than the size the pieces physically fit in.
 * - Heavy debris: always the smallest size, as many as the volume or weight needs.
 */
export function pickSize(volume: number, tons: number, heavy = false, minYards = 0): SizePick {
  const need = Math.max(0, volume) * HEADROOM;
  let size = HELPER_SIZES.find((s) => s.yd >= need) ?? LARGEST_SIZE;
  let count = 1;
  if (need > LARGEST_SIZE.yd) {
    count = Math.ceil(need / LARGEST_SIZE.yd);
    size = LARGEST_SIZE;
  }
  if (minYards && count === 1 && !heavy && size.yd < minYards) {
    size = HELPER_SIZES.find((s) => s.yd === minYards) ?? size;
  }
  if (heavy) {
    size = SMALLEST_SIZE;
    count = Math.max(1, Math.ceil(Math.max(volume / SMALLEST_SIZE.yd, tons / SMALLEST_SIZE.maxTons)));
  }
  return { size, count };
}

export type FillLevel = "ok" | "warn" | "bad";

export type Assessment = {
  /** What we recommend for this load. */
  recommended: SizePick;
  /** What is being shown: the recommendation, or the size the customer tapped to compare. */
  size: DumpsterSize;
  count: number;
  isRecommended: boolean;
  /** Comparing sizes only makes sense for a single, non-heavy dumpster. */
  canCompare: boolean;
  volume: number;
  tons: number;
  capacity: number;
  /** 1 = level with the rim. */
  fill: number;
  level: FillLevel;
  badge: string;
  headline: string;
  reason: string;
  /** Weight or heavy-debris note, when one applies. */
  note: string | null;
  /** "20 yard" or "2 × 40 yard" */
  name: string;
};

/** Above this share of capacity there is little room for extras. */
export const TIGHT_FILL = 0.92;

/**
 * Describe how a load sits in a dumpster: fill, badge, plain-language reason
 * and any weight warning. `compareYards` is a size the customer tapped to see
 * instead of the recommendation.
 */
export function assess(estimate: Estimate, opts: { adjust?: number; compareYards?: number | null } = {}): Assessment {
  const k = opts.adjust ?? 1;
  const volume = Math.max(0, estimate.volume) * k;
  const tons = Math.max(0, estimate.tons) * k;
  const heavy = !!estimate.heavy;
  const recommended = pickSize(volume, tons, heavy, estimate.minYards);
  const canCompare = !heavy && recommended.count === 1;
  const compared = canCompare && opts.compareYards ? HELPER_SIZES.find((s) => s.yd === opts.compareYards) : undefined;
  const size = compared ?? recommended.size;
  const count = compared ? 1 : recommended.count;
  const isRecommended = size === recommended.size;
  const capacity = size.yd * count;
  const fill = capacity > 0 ? volume / capacity : 0;
  const overweight = heavy ? tons > SMALLEST_SIZE.maxTons * count : tons > size.maxTons * count;
  const level: FillLevel = fill > 1 ? "bad" : fill > TIGHT_FILL || overweight ? "warn" : "ok";
  const name = `${count > 1 ? `${count} × ` : ""}${size.yd} yard`;

  const badge =
    fill > 1
      ? "Too small"
      : !isRecommended && size.yd > recommended.size.yd
        ? "More than needed"
        : overweight
          ? "Check weight"
          : fill > TIGHT_FILL
            ? "Tight fit"
            : "Good fit";

  let headline: string;
  let reason: string;
  if (!isRecommended) {
    if (fill > 1) {
      headline = `A ${size.yd} yard is too small`;
      reason = "This load would overflow it.";
    } else if (size.yd > recommended.size.yd) {
      headline = `A ${size.yd} yard is more than you need`;
      reason = `A ${recommended.size.yd} yard should do it.`;
    } else {
      headline = `A ${size.yd} yard is a tight fit`;
      reason = "There is little room for extras.";
    }
  } else if (count > 1) {
    headline = `You need ${count} × ${size.yd} yard dumpsters`;
    reason = heavy
      ? "Heavy material goes in a smaller dumpster so it stays under the weight limit."
      : "This is more than one 40 yard holds, so plan on more than one haul.";
  } else {
    headline = `A ${size.yd} yard fits`;
    reason = heavy
      ? "Heavy material goes in a smaller dumpster so it stays under the weight limit."
      : `Holds about ${size.pickupLoads} pickup truck loads, with room to spare.`;
  }

  let note: string | null = null;
  if (heavy && overweight) {
    note = `At about ${tons.toFixed(1)} tons, this is heavier than a 10 yard usually carries. Ask us about the weight allowance or a second haul.`;
  } else if (!heavy && overweight) {
    note = `Your debris may weigh more than the ${size.typicalTons} tons this size usually carries. Check the included weight for your ZIP before you book.`;
  } else if (heavy) {
    note = "Concrete, dirt and brick go in a 10 yard dumpster, one material at a time, and usually not filled to the top.";
  }

  return {
    recommended,
    size,
    count,
    isRecommended,
    canCompare,
    volume,
    tons,
    capacity,
    fill,
    level,
    badge,
    headline,
    reason,
    note,
    name,
  };
}

export type Guess = { project: ProjectKey; args: ProjectArgs };

/**
 * Built-in reader for "Describe it": find the project type and its size from
 * plain words. Used whenever the AI estimate is unavailable.
 */
export function guessProject(text: string): Guess {
  const s = text.toLowerCase();
  const num = (re: RegExp) => {
    const m = s.match(re);
    return m ? Number(m[1].replace(/,/g, "")) : null;
  };
  const dim = s.match(/(\d+)\s*(?:x|by|×)\s*(\d+)/);
  const area = dim ? Number(dim[1]) * Number(dim[2]) : num(/([\d,]+)\s*(?:sq|square f)/);
  const has = (words: string[]) => words.some((w) => s.includes(w));

  if (has(["concrete", "patio", "slab", "dirt", "soil", "brick", "asphalt drive"])) {
    return { project: "concrete", args: { sqft: area || 200, in: 4 } };
  }
  if (has(["shingle", "roof"])) {
    return {
      project: "roof",
      args: {
        sq: num(/(\d+)\s*squares?/) || (area ? area / 100 : 25),
        layers: has(["two layer", "2 layer", "second layer"]) ? 1 : has(["three layer", "3 layer"]) ? 2 : 0,
      },
    };
  }
  if (has(["kitchen"])) {
    return { project: "kitchen", args: { scale: area && area > 250 ? 2 : area && area < 120 ? 0 : 1 } };
  }
  if (has(["bath"])) {
    return { project: "bath", args: { scale: has(["primary", "master"]) ? 2 : has(["half", "powder"]) ? 0 : 1 } };
  }
  if (has(["deck"])) return { project: "deck", args: { sqft: area || 300 } };
  if (has(["carpet", "floor", "tile", "hardwood", "laminate"])) {
    return {
      project: "floor",
      args: { sqft: area || 500, mat: has(["tile"]) ? 2 : has(["wood", "laminate"]) ? 1 : 0 },
    };
  }
  if (has(["garage"])) {
    return {
      project: "garage",
      args: {
        scale: has(["3 car", "three car"]) ? 2 : has(["1 car", "one car"]) ? 0 : 1,
        clut: has(["packed", "full", "hoard"]) ? 1 : 0,
      },
    };
  }
  if (has(["house", "home", "estate", "bedroom", "hoard"])) {
    const bedrooms = num(/(\d+)\s*(?:bed|br)/);
    return {
      project: "house",
      args: {
        sqft: num(/([\d,]+)\s*sq/) || (bedrooms ? bedrooms * 600 + 400 : 1800),
        clut: has(["hoard", "packed", "lot of"]) ? 2 : 1,
      },
    };
  }
  if (has(["yard", "brush", "branch", "tree", "landscap"])) {
    return { project: "yard", args: { scale: has(["large", "whole", "acre"]) ? 2 : has(["small", "few"]) ? 0 : 1 } };
  }
  return { project: "move", args: { rooms: num(/(\d+)\s*rooms?/) || 4 } };
}

/** Run the built-in reader all the way to an estimate. */
export function guessEstimate(text: string): { guess: Guess; project: Project; estimate: Estimate } {
  const guess = guessProject(text);
  const project = getProject(guess.project);
  return { guess, project, estimate: project.calc({ ...defaultArgs(project), ...guess.args }) };
}

/** One decimal under 10, whole numbers above: "4.5", "12". */
export function formatAmount(n: number): string {
  return n < 10 ? n.toFixed(1) : String(Math.round(n));
}

export const EXAMPLE_DESCRIPTIONS = [
  "Gutting a 1950s bathroom, cast iron tub and tile",
  "Clearing out my mom's 3 bedroom house",
  "Tearing off 30 squares of shingles, two layers",
  "Removing a 15x20 concrete patio",
];
