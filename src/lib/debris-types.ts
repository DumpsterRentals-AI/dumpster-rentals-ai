/**
 * The one list of waste types. The home quote form, the booking form and the
 * size helper all read names from here, so a renamed type changes everywhere.
 */
export const WASTE_TYPES = [
  { name: "Mixed Household Trash", tip: "Household junk, furniture, appliances" },
  { name: "Construction Debris", tip: "Lumber, drywall, roofing materials" },
  { name: "Yard Waste", tip: "Branches, leaves, grass clippings" },
  { name: "Heavy Stuff", tip: "Concrete, brick, dirt and soil" },
  { name: "Asphalt", tip: "Road and driveway asphalt" },
] as const;

export type WasteType = (typeof WASTE_TYPES)[number]["name"];

export const WASTE_TYPE_NAMES: string[] = WASTE_TYPES.map((t) => t.name);

/** Used when a customer picks nothing. */
export const DEFAULT_WASTE_TYPE: WasteType = "Mixed Household Trash";

/** Names used before the list was renamed. Old links and saved plans still carry them. */
const OLD_NAMES: Record<string, WasteType> = {
  "General Waste": "Mixed Household Trash",
  Construction: "Construction Debris",
  "Concrete/Brick": "Heavy Stuff",
  Dirt: "Heavy Stuff",
};

/** Turn any list of names, old or new, into current names without repeats. */
export function currentWasteTypes(names: string[]): string[] {
  const out: string[] = [];
  for (const raw of names) {
    const name = OLD_NAMES[raw.trim()] ?? raw.trim();
    if (WASTE_TYPE_NAMES.includes(name) && !out.includes(name)) out.push(name);
  }
  return out;
}

/** Maps waste-type names to Supabase `dra_pricing.debris_type` values. */
export const WASTE_TYPE_TO_DB: Record<string, string[]> = {
  "Mixed Household Trash": ["constructionDebris"],
  "Construction Debris": ["constructionDebris", "roofingMaterials"],
  "Yard Waste": ["yardWaste"],
  "Heavy Stuff": ["constructionDebris"],
  Asphalt: ["constructionDebris"],
};

export function mapWasteTypesToDb(selected: string[]): string[] {
  const dbTypes = new Set<string>();
  for (const label of currentWasteTypes(selected)) {
    for (const dbType of WASTE_TYPE_TO_DB[label] ?? ["constructionDebris"]) {
      dbTypes.add(dbType);
    }
  }
  if (dbTypes.size === 0) dbTypes.add("constructionDebris");
  return Array.from(dbTypes);
}
