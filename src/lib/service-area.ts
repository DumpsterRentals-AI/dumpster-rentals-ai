/**
 * Where we deliver right now, read live from the service_zip_codes table in
 * Supabase. Nothing here is hardcoded: a page that can't read the table leaves
 * the numbers and the place names out.
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { countOf } from "@/lib/utils";

export type ServiceZipRow = {
  zip: string | null;
  city: string | null;
  county: string | null;
  state: string | null;
};

export type ServiceCounty = { name: string; zipCount: number; towns: string[] };

export type ServiceState = {
  /** Two-letter code as stored, e.g. "VA". */
  code: string;
  name: string;
  zipCount: number;
  counties: ServiceCounty[];
};

export type ServiceArea = { zipCount: number; townCount: number; states: ServiceState[] };

/** Postal codes to state names. Reference data, not a list of where we deliver. */
const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
  CT: "Connecticut", DE: "Delaware", DC: "Washington, D.C.", FL: "Florida", GA: "Georgia", HI: "Hawaii",
  ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
  MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
  OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
  WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

/** "VA" becomes "Virginia". Anything unrecognised is shown as stored. */
export const stateName = (code: string): string => STATE_NAMES[code.trim().toUpperCase()] ?? code.trim();

const clean = (value: string | null | undefined): string => (value ?? "").trim().replace(/\s+/g, " ");
const byName = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" });

type CountyTally = { name: string; zipCount: number; towns: Map<string, string> };
type StateTally = { zipCount: number; counties: Map<string, CountyTally> };

/**
 * Group the service list into states, counties and towns.
 *
 * A ZIP is counted once however many times it is listed, and rows without a
 * valid ZIP are ignored. States come largest first; counties and towns are in
 * alphabetical order. A town is counted once per state, even when its ZIPs
 * fall in two counties. Returns null when there is nothing to show.
 */
export function summarizeServiceArea(rows: ServiceZipRow[]): ServiceArea | null {
  const zips = new Set<string>();
  const towns = new Set<string>();
  const states = new Map<string, StateTally>();

  for (const row of rows) {
    const zip = clean(row.zip);
    if (!/^\d{5}$/.test(zip) || zips.has(zip)) continue;
    zips.add(zip);

    const code = clean(row.state).toUpperCase();
    if (!code) continue;
    const state: StateTally = states.get(code) ?? { zipCount: 0, counties: new Map() };
    states.set(code, state);
    state.zipCount += 1;

    // Names are matched without regard to capitals, and shown as first written.
    const countyName = clean(row.county);
    const county: CountyTally = state.counties.get(countyName.toLowerCase()) ?? {
      name: countyName,
      zipCount: 0,
      towns: new Map(),
    };
    state.counties.set(countyName.toLowerCase(), county);
    county.zipCount += 1;

    const town = clean(row.city);
    if (town) {
      if (!county.towns.has(town.toLowerCase())) county.towns.set(town.toLowerCase(), town);
      towns.add(`${code}|${town.toLowerCase()}`);
    }
  }

  if (zips.size === 0) return null;

  return {
    zipCount: zips.size,
    townCount: towns.size,
    states: [...states.entries()]
      .map(([code, state]) => ({
        code,
        name: stateName(code),
        zipCount: state.zipCount,
        counties: [...state.counties.values()]
          .map((county) => ({
            name: county.name,
            zipCount: county.zipCount,
            towns: [...county.towns.values()].sort(byName),
          }))
          .sort((a, b) => byName(a.name, b.name)),
      }))
      .sort((a, b) => b.zipCount - a.zipCount || byName(a.name, b.name)),
  };
}

/** "Virginia", "Virginia and Maryland", "Virginia, Maryland and West Virginia". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** One sentence saying where we deliver, using only what the service list holds. */
export function describeServiceArea(area: ServiceArea): string {
  const zips = countOf(area.zipCount, "ZIP code", "ZIP codes");
  const towns = area.townCount > 0 ? ` in ${countOf(area.townCount, "town", "towns and cities")}` : "";
  const names = area.states.map((state) => state.name);
  const where = names.length === 0 ? "" : names.length === 1 ? ` in ${names[0]}` : ` across ${joinNames(names)}`;
  return `We deliver to ${zips}${towns}${where}.`;
}

const PAGE_SIZE = 1000;
const MAX_PAGES = 20;

/** Every row of the service list, read a page at a time so a long list is not cut short. */
export async function fetchServiceZipRows(): Promise<ServiceZipRow[]> {
  const rows: ServiceZipRow[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data, error } = await supabase
      .from("service_zip_codes")
      .select("zip, city, county, state")
      .order("zip")
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}

/**
 * The service area, cached for ten minutes because it changes rarely. The home
 * page's first screen and its service-area section share this one request.
 */
export function useServiceArea() {
  return useQuery({
    queryKey: ["service-area"],
    queryFn: async () => summarizeServiceArea(await fetchServiceZipRows()),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
