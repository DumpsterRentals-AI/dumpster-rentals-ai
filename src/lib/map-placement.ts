/**
 * Satellite placement: the maths behind dropping a to-scale dumpster on an
 * aerial photo of the customer's property, and the note the driver gets.
 *
 * Nothing here talks to a map provider, so it can be tested on its own.
 */

import { getSize } from "@/lib/dumpster-sizes";
import { PERMIT_AREAS, SLOPE_LABELS, SURFACE_LABELS, flagNotes, type SiteFactors } from "@/lib/driveway-fit";

export type LatLng = { lat: number; lng: number };

/** Where the customer set the dumpster down on the satellite view. */
export type MapPlacement = LatLng & {
  /** Direction the long side runs, in degrees clockwise from north, 0 to 179. */
  heading: number;
};

const FT_TO_M = 0.3048;
const EARTH_RADIUS_M = 6378137;
const TILE_PX = 256;

/** Ground distance covered by one screen pixel on a web map at this latitude and zoom. */
export function metersPerPixel(lat: number, zoom: number): number {
  return (Math.cos((lat * Math.PI) / 180) * 2 * Math.PI * EARTH_RADIUS_M) / (TILE_PX * 2 ** zoom);
}

/** The dumpster's footprint in screen pixels, so it is drawn to the map's scale. */
export function footprintPixels(sizeYards: number, lat: number, zoom: number): { length: number; width: number } {
  const size = getSize(sizeYards);
  const mpp = metersPerPixel(lat, zoom);
  return { length: (size.length * FT_TO_M) / mpp, width: (size.width * FT_TO_M) / mpp };
}

/** A rectangle looks the same turned half way round, so headings live in 0 to 179. */
export function normalizeHeading(degrees: number): number {
  const h = Math.round(degrees) % 180;
  return h < 0 ? h + 180 : h;
}

/** Move a point by a distance in feet north and east. Fine for the short hops a yard needs. */
export function moveByFeet(from: LatLng, northFt: number, eastFt: number): LatLng {
  const dLat = ((northFt * FT_TO_M) / EARTH_RADIUS_M) * (180 / Math.PI);
  const dLng =
    ((eastFt * FT_TO_M) / (EARTH_RADIUS_M * Math.cos((from.lat * Math.PI) / 180))) * (180 / Math.PI);
  return { lat: from.lat + dLat, lng: from.lng + dLng };
}

/** Straight-line distance between two nearby points, in feet. */
export function feetBetween(a: LatLng, b: LatLng): number {
  const north = ((b.lat - a.lat) * Math.PI) / 180;
  const east = (((b.lng - a.lng) * Math.PI) / 180) * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return (Math.hypot(north, east) * EARTH_RADIUS_M) / FT_TO_M;
}

/** The four corners of the footprint on the ground, clockwise from the front left. */
export function footprintCorners(p: MapPlacement, sizeYards: number): LatLng[] {
  const size = getSize(sizeYards);
  const t = (p.heading * Math.PI) / 180;
  const halfL = size.length / 2;
  const halfW = size.width / 2;
  // Along the long side, then across it, as north and east parts.
  const along = { n: Math.cos(t), e: Math.sin(t) };
  const across = { n: -Math.sin(t), e: Math.cos(t) };
  return [
    [halfL, -halfW],
    [halfL, halfW],
    [-halfL, halfW],
    [-halfL, -halfW],
  ].map(([l, w]) => moveByFeet(p, l * along.n + w * across.n, l * along.e + w * across.e));
}

const AXES = ["north to south", "northeast to southwest", "east to west", "northwest to southeast"];

/** Plain words for which way the long side runs, e.g. "northeast to southwest". */
export function compassAxis(heading: number): string {
  return AXES[Math.round(normalizeHeading(heading) / 45) % 4];
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/** The part of a link that carries a placement: `at=38.9,-77.4&turn=45&size=15`. */
export function placementQuery(p: MapPlacement, sizeYards: number): string {
  return `at=${round6(p.lat)},${round6(p.lng)}&turn=${normalizeHeading(p.heading)}&size=${sizeYards}`;
}

/** Read a placement back out of a link. Returns null when the link does not hold a real one. */
export function parsePlacementQuery(search: string): { placement: MapPlacement; sizeYards: number } | null {
  const params = new URLSearchParams(search);
  const [lat, lng] = (params.get("at") ?? "").split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 85 || Math.abs(lng) > 180) return null;
  if (lat === 0 && lng === 0) return null;
  const turn = Number(params.get("turn") ?? 0);
  const size = Number(params.get("size") ?? 0);
  return {
    placement: { lat, lng, heading: normalizeHeading(Number.isFinite(turn) ? turn : 0) },
    sizeYards: getSize(size).yd,
  };
}

const SPOT_WORDS = {
  driveway: "on the driveway",
  street: "on the street",
  yard: "in the yard or lot (off pavement)",
} as const;

/**
 * The note saved with the order. When the customer marked a spot on the
 * satellite view it carries the exact point and a link that reopens the
 * picture for the driver; otherwise it just says where they want it.
 *
 * `siteUrl` is this site's address, e.g. "https://example.com".
 */
export function mapPlacementSummary(
  sizeYards: number,
  placement: MapPlacement | null,
  f: SiteFactors,
  siteUrl: string,
): string {
  const parts: string[] = [];
  const where =
    f.spot === "driveway" ? `${SPOT_WORDS.driveway} (${SURFACE_LABELS[f.surface].toLowerCase()})` : SPOT_WORDS[f.spot];
  if (placement) {
    parts.push(
      `Spot marked on the satellite view, ${where}`,
      `long side runs ${compassAxis(placement.heading)}`,
      `at ${round6(placement.lat)}, ${round6(placement.lng)}`,
    );
  } else {
    parts.push(`Place ${where}`);
  }
  if (f.spot === "street" && f.permitArea) parts.push(`permit area: ${PERMIT_AREAS[f.permitArea].label}`);
  if (f.slope !== "flat") parts.push(SLOPE_LABELS[f.slope].toLowerCase());
  parts.push(...flagNotes(f));
  const note = `${sizeYards}-yd dumpster. ${parts.join("; ")}.`;
  return placement
    ? `${note} See the spot: ${siteUrl.replace(/\/+$/, "")}/placement?${placementQuery(placement, sizeYards)}`
    : note;
}
