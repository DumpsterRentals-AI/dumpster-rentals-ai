/**
 * The one place dumpster dimensions live. The home size cards, the size pages,
 * the driveway fit checker and the size helper all read from here, so a number
 * changed here changes everywhere.
 *
 * Measurements are outside dimensions in feet. Prices are NOT here: they come
 * from Supabase (see quote-pricing.ts and booking.ts).
 */

export type DumpsterSize = {
  /** Nominal capacity in cubic yards. */
  yd: number;
  length: number;
  width: number;
  height: number;
  /** Roughly how many pickup-truck loads it holds. */
  pickupLoads: number;
  /** Roughly how many 33-gallon trash bags it holds. */
  bags: string;
  /** Typical load weight in tons, as a guide. The included weight comes from pricing. */
  typicalTons: string;
  /** Weight in tons above which a load of this size is usually overweight. */
  maxTons: number;
};

export const SIZES: DumpsterSize[] = [
  { yd: 10, length: 12, width: 8, height: 3.5, pickupLoads: 4, bags: "50 to 70", typicalTons: "1–2", maxTons: 2 },
  { yd: 12, length: 14, width: 7.5, height: 4, pickupLoads: 5, bags: "60 to 80", typicalTons: "1–2", maxTons: 2 },
  { yd: 15, length: 16, width: 8, height: 4, pickupLoads: 6, bags: "80 to 100", typicalTons: "2–3", maxTons: 3 },
  { yd: 20, length: 22, width: 8, height: 4, pickupLoads: 8, bags: "110 to 130", typicalTons: "2–4", maxTons: 4 },
  { yd: 30, length: 22, width: 8, height: 6, pickupLoads: 12, bags: "170 to 190", typicalTons: "3–5", maxTons: 5 },
  { yd: 40, length: 22, width: 8, height: 8, pickupLoads: 16, bags: "230 to 250", typicalTons: "4–6", maxTons: 6 },
];

export const SIZE_YARDS = SIZES.map((s) => s.yd);

export const LARGEST_SIZE = SIZES[SIZES.length - 1];
export const SMALLEST_SIZE = SIZES[0];

/** The 20 yard, the most common size. */
const MOST_COMMON_SIZE = SIZES.find((s) => s.yd === 20) as DumpsterSize;

/** Look a size up by yards. Falls back to the 20 yard, the most common size. */
export function getSize(yd: number): DumpsterSize {
  return SIZES.find((s) => s.yd === yd) ?? MOST_COMMON_SIZE;
}

/**
 * The sizes the size helper picks from and compares. The 12 yard is listed on
 * the site but has no prices yet, so the helper keeps to the sizes around it:
 * a load that fits a 12 yard is still sent to the 15 yard, which can be booked
 * online. Remove the filter once the 12 yard has prices.
 */
export const HELPER_SIZES = SIZES.filter((s) => s.yd !== 12);

export function hasSize(yd: number): boolean {
  return SIZES.some((s) => s.yd === yd);
}

/** "22 × 8 × 4 ft" */
export function formatDims(s: DumpsterSize): string {
  return `${s.length} × ${s.width} × ${s.height} ft`;
}

/** Height of the adult drawn beside the dumpster for scale. */
export const PERSON_HEIGHT_FT = 5.75;
