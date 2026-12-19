/**
 * Driveway fit logic: does a roll-off dumpster fit on a driveway of a given size,
 * and what else should the customer think about before choosing a spot?
 *
 * All measurements are in feet. The clearances are common industry rules of thumb,
 * not guarantees — the driver makes the final call on site.
 */

export type DumpsterDims = { length: number; width: number; height: number };

/** Outside dimensions per size. Keep in sync with the size detail pages. */
export const DUMPSTER_DIMS: Record<number, DumpsterDims> = {
  10: { length: 13, width: 8, height: 3.5 },
  15: { length: 16, width: 8, height: 4 },
  20: { length: 22, width: 8, height: 3.5 },
  30: { length: 22, width: 8, height: 5.5 },
  40: { length: 22, width: 8, height: 8 },
};

export const DUMPSTER_SIZES = Object.keys(DUMPSTER_DIMS).map(Number);

/** Width the delivery truck needs to back in. */
export const TRUCK_WIDTH_FT = 10.5;
/** Space behind the dumpster to swing the rear door fully open for walk-in loading. */
export const DOOR_SWING_FT = 8;
/** Overhead room the truck needs to tilt its bed and roll the dumpster off. */
export const OVERHEAD_CLEARANCE_FT = 23;
/** Straight run the truck needs in front of the drop spot (truck + dumpster). */
export const TRUCK_APPROACH_FT = 60;
/** A typical parked car, used for "can I still park?" checks and as a scale reference. */
export const CAR_FT = { length: 15.5, width: 6 };
/** Comfortable lane to drive a car past the dumpster. */
export const CAR_LANE_FT = 9;

export type FitStatus = "fits" | "tight" | "no-fit";

export type FitResult = {
  status: FitStatus;
  headline: string;
  /** Things that are fine. */
  good: string[];
  /** Things to watch out for. */
  warnings: string[];
  spareLength: number;
  spareWidth: number;
};

export function getDims(sizeYards: number): DumpsterDims {
  return DUMPSTER_DIMS[sizeYards] ?? DUMPSTER_DIMS[20];
}

const ft = (n: number) => `${Math.round(n * 10) / 10} ft`;

export function checkFit(
  sizeYards: number,
  drivewayLength: number,
  drivewayWidth: number,
): FitResult {
  const d = getDims(sizeYards);
  const spareLength = drivewayLength - d.length;
  const spareWidth = drivewayWidth - d.width;
  const good: string[] = [];
  const warnings: string[] = [];

  if (spareLength < 0 || spareWidth < 0) {
    if (spareLength < 0) {
      warnings.push(
        `The dumpster is ${ft(d.length)} long — ${ft(-spareLength)} longer than your driveway.`,
      );
    }
    if (spareWidth < 0) {
      warnings.push(
        `The dumpster is ${ft(d.width)} wide — ${ft(-spareWidth)} wider than your driveway.`,
      );
    }
    return {
      status: "no-fit",
      headline: `A ${sizeYards}-yard dumpster won't fit on this driveway.`,
      good,
      warnings,
      spareLength,
      spareWidth,
    };
  }

  let tight = false;

  if (drivewayWidth < TRUCK_WIDTH_FT) {
    tight = true;
    warnings.push(
      `The delivery truck needs about ${ft(TRUCK_WIDTH_FT)} of width to back in. Yours is ${ft(drivewayWidth)}, so the truck may ride over the edges.`,
    );
  } else {
    good.push(`Wide enough for the delivery truck (needs about ${ft(TRUCK_WIDTH_FT)}).`);
  }

  if (spareLength < DOOR_SWING_FT) {
    tight = true;
    warnings.push(
      `Only ${ft(spareLength)} left over lengthwise. The rear door needs about ${ft(DOOR_SWING_FT)} to swing open, so you may have to load over the sides.`,
    );
  } else {
    good.push(`Room to swing the rear door open and walk items in.`);
  }

  if (spareWidth >= CAR_LANE_FT) {
    good.push(`About ${ft(spareWidth)} left beside it — enough to drive a car past.`);
  } else {
    warnings.push(
      `Only ${ft(spareWidth)} left beside it, so cars can't get past. Move any vehicles you'll need out of the garage before delivery.`,
    );
  }

  if (spareLength >= CAR_FT.length + 2) {
    good.push(`About ${ft(spareLength)} of driveway left over — enough to park a car in line with it.`);
  }

  return {
    status: tight ? "tight" : "fits",
    headline: tight
      ? `A ${sizeYards}-yard dumpster fits, but it will be tight.`
      : `A ${sizeYards}-yard dumpster fits comfortably.`,
    good,
    warnings,
    spareLength,
    spareWidth,
  };
}

/** Largest size that fits without being tight, or null if none does. */
export function largestComfortableSize(
  drivewayLength: number,
  drivewayWidth: number,
): number | null {
  const fitting = DUMPSTER_SIZES.filter(
    (s) => checkFit(s, drivewayLength, drivewayWidth).status === "fits",
  );
  return fitting.length ? Math.max(...fitting) : null;
}

export type Surface = "concrete" | "asphalt" | "pavers" | "gravel" | "grass";
export type Slope = "flat" | "slight" | "steep";
export type SidePosition = "left" | "center" | "right";
export type DepthPosition = "house" | "middle" | "street";

export type SiteFactors = {
  surface: Surface;
  slope: Slope;
  overheadObstacles: boolean;
  needGarageAccess: boolean;
  narrowEntry: boolean;
  hoa: boolean;
  side: SidePosition;
  depth: DepthPosition;
};

export const DEFAULT_FACTORS: SiteFactors = {
  surface: "concrete",
  slope: "flat",
  overheadObstacles: false,
  needGarageAccess: false,
  narrowEntry: false,
  hoa: false,
  side: "center",
  depth: "middle",
};

export const SURFACE_LABELS: Record<Surface, string> = {
  concrete: "Concrete",
  asphalt: "Asphalt / blacktop",
  pavers: "Pavers or decorative stone",
  gravel: "Gravel",
  grass: "Grass or dirt",
};

export const SLOPE_LABELS: Record<Slope, string> = {
  flat: "Flat",
  slight: "Slight slope",
  steep: "Steep slope",
};

/** Advice for the site conditions the customer told us about. */
export function siteAdvice(f: SiteFactors, fit: FitResult): string[] {
  const tips: string[] = [];

  if (f.surface === "asphalt") {
    tips.push(
      "Asphalt can dent under a loaded dumpster, especially in hot weather. Lay plywood or 2x10 boards under the rollers — ask us and the driver can place it on boards you set out.",
    );
  } else if (f.surface === "pavers") {
    tips.push(
      "Pavers can crack or shift under the weight. Put down plywood sheets first, or consider placing it on the street instead.",
    );
  } else if (f.surface === "gravel") {
    tips.push("Gravel works, but expect some ruts where the truck and rollers sit.");
  } else if (f.surface === "grass") {
    tips.push(
      "Soft ground is risky: a loaded truck can sink or leave deep ruts, and drivers may refuse if it's wet. Use a hard surface if you can.",
    );
  } else {
    tips.push("Concrete handles the weight well. Boards under the rollers still help prevent scuffs.");
  }

  if (f.slope === "steep") {
    tips.push(
      "Dumpsters can't be dropped safely on a steep slope — they can roll and doors can swing. Pick the flattest spot, or call us to talk through options.",
    );
  } else if (f.slope === "slight") {
    tips.push("A slight slope is usually fine. The driver will pick the most level spot and block the wheels so it stays put.");
  }

  if (f.overheadObstacles) {
    tips.push(
      `The truck tilts its bed to unload and needs about ${OVERHEAD_CLEARANCE_FT} ft of open sky. Pick a spot clear of wires, tree limbs and roof overhangs.`,
    );
  }

  if (f.needGarageAccess && fit.spareWidth < CAR_LANE_FT) {
    tips.push(
      "You said you need to get vehicles in and out, but there isn't room to drive past. Park the cars you need on the street before delivery day.",
    );
  } else if (f.needGarageAccess) {
    tips.push("Place it to one side so the garage door you use stays clear.");
  }

  if (f.narrowEntry) {
    tips.push(
      `The truck needs about ${TRUCK_WIDTH_FT} ft of width and roughly ${TRUCK_APPROACH_FT} ft of straight approach. Tell us about gates, tight turns or parked cars on the street.`,
    );
  }

  if (f.hoa) {
    tips.push("Check your HOA rules first — some limit how long a dumpster can sit or require approval.");
  }

  return tips;
}

/** Short plain-text summary to save with the order so the driver sees it. */
export function placementSummary(
  sizeYards: number,
  drivewayLength: number,
  drivewayWidth: number,
  f: SiteFactors,
): string {
  const side = { left: "left side", center: "centered", right: "right side" }[f.side];
  const depth = { house: "near the house", middle: "middle of driveway", street: "near the street" }[
    f.depth
  ];
  const parts = [
    `Driveway approx. ${drivewayLength} ft long x ${drivewayWidth} ft wide`,
    `${SURFACE_LABELS[f.surface].toLowerCase()}`,
    `${SLOPE_LABELS[f.slope].toLowerCase()}`,
    `preferred spot: ${side}, ${depth}`,
  ];
  if (f.overheadObstacles) parts.push("overhead wires/branches nearby");
  if (f.needGarageAccess) parts.push("needs garage/vehicle access kept clear");
  if (f.narrowEntry) parts.push("narrow entry, gate or tight turn");
  if (f.hoa) parts.push("HOA community");
  return `${sizeYards}-yd dumpster. ${parts.join("; ")}.`;
}
