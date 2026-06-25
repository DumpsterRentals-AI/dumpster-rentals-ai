/** Maps UI waste-type labels to Supabase `dra_pricing.debris_type` values. */
export const WASTE_TYPE_TO_DB: Record<string, string[]> = {
  "General Waste": ["constructionDebris"],
  "Yard Waste": ["yardWaste"],
  "Concrete/Brick": ["constructionDebris"],
  Construction: ["constructionDebris", "roofingMaterials"],
  Dirt: ["constructionDebris"],
  Asphalt: ["constructionDebris"],
};

export function mapWasteTypesToDb(selected: string[]): string[] {
  const dbTypes = new Set<string>();
  for (const label of selected) {
    for (const dbType of WASTE_TYPE_TO_DB[label] ?? ["constructionDebris"]) {
      dbTypes.add(dbType);
    }
  }
  return Array.from(dbTypes);
}
