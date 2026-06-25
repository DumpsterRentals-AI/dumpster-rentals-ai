export const WASTE_TYPES = [
  { name: "General Waste", emoji: "🏠", tip: "Furniture, junk, household stuff" },
  { name: "Yard Waste", emoji: "🌿", tip: "Leaves, branches, grass" },
  { name: "Construction", emoji: "🔨", tip: "Wood, drywall, remodeling debris" },
  { name: "Concrete/Brick", emoji: "🧱", tip: "Heavy masonry materials" },
  { name: "Dirt", emoji: "⛰️", tip: "Clean fill dirt and soil" },
  { name: "Asphalt", emoji: "🛣️", tip: "Road and driveway asphalt" },
] as const;

export const WASTE_TYPE_NAMES = WASTE_TYPES.map((t) => t.name);
