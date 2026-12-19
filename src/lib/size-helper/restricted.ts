/**
 * Things that need a word with us before they go in a dumpster. Shown as a
 * tap-to-flag checklist in the size helper and as an FAQ list.
 *
 * Notes say what to do, never what it costs: any charge is confirmed for the
 * customer's ZIP before delivery.
 */
export type RestrictedItem = {
  id: string;
  /** Short label for the tap-to-flag button. */
  label: string;
  /** What the customer needs to know. */
  note: string;
  /** "no" = never goes in. "ask" = check with us first. */
  rule: "no" | "ask";
};

export const RESTRICTED_ITEMS: RestrictedItem[] = [
  {
    id: "mattress",
    label: "Mattress or box spring",
    rule: "ask",
    note: "Mattresses and box springs are handled separately at the landfill. Tell us how many so we can confirm before delivery.",
  },
  {
    id: "fridge",
    label: "Fridge, freezer or AC unit",
    rule: "ask",
    note: "Fridges, freezers and AC units hold refrigerant that has to be removed first. Ask us before loading one.",
  },
  {
    id: "tires",
    label: "Tires",
    rule: "no",
    note: "Tires are not allowed. A tire shop will take them.",
  },
  {
    id: "paint",
    label: "Paint, stain or chemicals",
    rule: "no",
    note: "Liquid paint, stain and chemicals are not allowed. Dried latex paint is fine. Take the rest to a household hazardous waste site.",
  },
  {
    id: "ewaste",
    label: "TVs, computers or batteries",
    rule: "no",
    note: "Batteries are not allowed. TVs and computers usually need an e-waste drop-off, so ask us first.",
  },
  {
    id: "propane",
    label: "Propane tanks",
    rule: "no",
    note: "Propane tanks are not allowed.",
  },
  {
    id: "heavy",
    label: "Concrete, brick or dirt",
    rule: "ask",
    note: "Concrete, brick and dirt are heavy. They go in their own 10 yard dumpster, one material at a time, and not filled to the top.",
  },
  {
    id: "yard",
    label: "Yard waste",
    rule: "ask",
    note: "Yard waste often has to be kept separate from construction debris. Tell us if you have both.",
  },
  {
    id: "heater",
    label: "Water heater",
    rule: "ask",
    note: "Water heaters usually can't go in. A scrap metal yard will take one.",
  },
  {
    id: "stump",
    label: "Stumps or treated lumber",
    rule: "ask",
    note: "Stumps and treated lumber are allowed in some areas and not in others, so ask us first.",
  },
];

export function restrictedById(ids: Iterable<string>): RestrictedItem[] {
  const wanted = new Set(ids);
  return RESTRICTED_ITEMS.filter((item) => wanted.has(item.id));
}

/** Words in an item's name that point at something on the list above. */
const NAME_HINTS: Array<[RegExp, string]> = [
  [/mattress|box spring/i, "mattress"],
  [/fridge|refrigerator|freezer|air condition|\bac\b/i, "fridge"],
  [/\btires?\b/i, "tires"],
  [/\btv\b|television|computer|monitor|batter/i, "ewaste"],
  [/propane/i, "propane"],
  [/water heater/i, "heater"],
  [/stump/i, "stump"],
];

/** Which checklist entries a list of item names touches, in checklist order. */
export function flagsForNames(names: string[]): string[] {
  const hit = new Set<string>();
  for (const name of names) {
    for (const [pattern, id] of NAME_HINTS) if (pattern.test(name)) hit.add(id);
  }
  return RESTRICTED_ITEMS.filter((item) => hit.has(item.id)).map((item) => item.id);
}
