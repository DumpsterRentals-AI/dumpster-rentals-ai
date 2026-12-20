/**
 * "List your items": a catalogue of typical household pieces, a plain-word
 * reader ("3 lawn chairs, a 70 inch TV and a couch") and a packing check that
 * tells us whether bulky pieces would stick out above the rim.
 */
import { HELPER_SIZES, type DumpsterSize } from "@/lib/dumpster-sizes";
import type { Estimate } from "@/lib/size-helper/projects";

export const ITEM_KINDS = ["couch", "chair", "table", "flat", "tv", "appl", "bag", "cbox", "roll", "box"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** [length, depth, height] in inches. */
export type Inches = [number, number, number];

export type CatalogItem = {
  id: string;
  name: string;
  dims: Inches;
  pounds: number;
  kind: ItemKind;
  /** Words that mean this item, longest match wins. */
  keywords: string[];
};

const c = (id: string, name: string, dims: Inches, pounds: number, kind: ItemKind, keywords: string[]): CatalogItem => ({
  id,
  name,
  dims,
  pounds,
  kind,
  keywords,
});

/** Typical sizes and weights. Always shown as "typical" and always editable. */
export const CATALOG: CatalogItem[] = [
  c("sectional", "Sectional sofa", [110, 65, 34], 300, "couch", ["sectional"]),
  c("loveseat", "Loveseat", [60, 35, 34], 120, "couch", ["loveseat", "love seat"]),
  c("couch", "Couch", [84, 36, 34], 180, "couch", ["couch", "sofa", "futon"]),
  c("recliner", "Recliner or armchair", [36, 38, 40], 90, "chair", ["recliner", "armchair", "arm chair", "easy chair"]),
  c("lawnchair", "Lawn chair", [24, 26, 34], 8, "chair", [
    "lawn chair",
    "patio chair",
    "folding chair",
    "deck chair",
    "camp chair",
    "adirondack",
  ]),
  c("officechair", "Office chair", [26, 26, 40], 40, "chair", ["office chair", "desk chair"]),
  c("chair", "Dining chair", [18, 20, 36], 15, "chair", ["chair", "stool"]),
  c("boxspring", "Box spring", [80, 60, 9], 70, "flat", ["box spring", "boxspring"]),
  c("mattress", "Mattress", [80, 60, 11], 100, "flat", ["mattress"]),
  c("bedframe", "Bed frame", [82, 62, 14], 90, "flat", ["bed frame", "bedframe", "headboard", "bed"]),
  c("crib", "Crib, taken apart", [54, 30, 10], 50, "flat", ["crib"]),
  c("nightstand", "Nightstand", [24, 18, 26], 40, "box", ["nightstand", "night stand", "end table", "side table"]),
  c("dresser", "Dresser", [60, 20, 34], 150, "box", ["dresser", "chest of drawers", "armoire", "wardrobe"]),
  c("bookshelf", "Bookshelf", [32, 12, 72], 70, "box", ["bookshelf", "bookcase", "shelf", "shelving"]),
  c("tvstand", "TV stand", [58, 18, 22], 80, "box", ["tv stand", "tv console", "entertainment center", "media console"]),
  c("patiotable", "Patio table", [48, 48, 28], 50, "table", ["patio table", "picnic table", "outdoor table"]),
  c("coffeetable", "Coffee table", [48, 24, 18], 50, "table", ["coffee table"]),
  c("desk", "Desk", [60, 30, 30], 100, "table", ["desk", "workbench"]),
  c("table", "Dining table", [72, 38, 30], 120, "table", ["table"]),
  c("tv", "TV", [48, 3, 28], 40, "tv", ["tv", "television", "flat screen", "flatscreen", "monitor"]),
  c("fridge", "Fridge", [33, 32, 69], 250, "appl", ["fridge", "refrigerator", "freezer"]),
  c("washer", "Washer", [27, 30, 39], 170, "appl", ["washer", "washing machine"]),
  c("dryer", "Dryer", [27, 30, 39], 125, "appl", ["dryer"]),
  c("stove", "Stove", [30, 27, 36], 170, "appl", ["stove", "oven", "range"]),
  c("dishwasher", "Dishwasher", [24, 24, 34], 80, "appl", ["dishwasher"]),
  c("microwave", "Microwave", [22, 16, 13], 35, "appl", ["microwave"]),
  c("heater", "Water heater", [22, 22, 58], 130, "appl", ["water heater", "hot water"]),
  c("toilet", "Toilet", [28, 20, 30], 90, "appl", ["toilet"]),
  c("tub", "Bathtub", [60, 30, 18], 150, "appl", ["bathtub", "bath tub", "tub"]),
  c("vanity", "Bathroom vanity", [36, 21, 34], 90, "box", ["vanity", "sink"]),
  c("cabinet", "Kitchen cabinet", [30, 24, 34], 60, "box", ["cabinet", "cupboard"]),
  c("door", "Door", [80, 32, 2], 40, "flat", ["door"]),
  c("carpet", "Rolled carpet or rug", [144, 14, 14], 100, "roll", ["carpet", "rug"]),
  c("bike", "Bike", [68, 40, 10], 30, "flat", ["bike", "bicycle"]),
  c("grill", "Grill", [54, 24, 46], 100, "box", ["grill", "bbq", "barbecue", "smoker"]),
  c("mower", "Lawn mower", [36, 22, 18], 70, "box", ["mower"]),
  c("treadmill", "Treadmill", [70, 34, 14], 200, "flat", ["treadmill", "elliptical", "exercise bike"]),
  c("piano", "Upright piano", [58, 24, 48], 400, "box", ["piano"]),
  c("hottub", "Hot tub", [84, 84, 36], 700, "box", ["hot tub", "jacuzzi", "spa"]),
  c("pallet", "Pallet", [48, 40, 6], 40, "flat", ["pallet"]),
  c("bag", "Trash bag", [20, 20, 19], 20, "bag", ["trash bag", "garbage bag", "bag"]),
  c("mbox", "Moving box", [18, 18, 16], 25, "cbox", ["moving box", "box", "tote", "bin"]),
];

/** One-tap buttons, in display order. */
export const QUICK_ITEMS = [
  "couch",
  "mattress",
  "tv",
  "lawnchair",
  "chair",
  "table",
  "dresser",
  "fridge",
  "washer",
  "desk",
  "bag",
  "mbox",
];

export function catalogItem(id: string): CatalogItem | undefined {
  return CATALOG.find((x) => x.id === id);
}

export type ListedItem = {
  name: string;
  quantity: number;
  /** [length, depth, height] in inches. */
  dims: Inches;
  /** Weight of one piece. */
  pounds: number;
  kind: ItemKind;
  /** Where the size came from, shown to the customer. */
  source: string;
};

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  dozen: 12,
  couple: 2,
  few: 3,
  pair: 2,
};

const FILLER = new Set(
  "a an the my our old of and some with from in inch inches in. x by size sized bought at big small large little huge tiny mini compact king queen twin full kids kid xl oversized medium regular normal standard used broken".split(
    " ",
  ),
);

const clampInt = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n) || lo));

/** Build an item with every number forced into a safe range. */
export function makeItem(
  name: string,
  quantity: number,
  dims: number[],
  pounds: number,
  kind: string,
  source: string,
): ListedItem {
  return {
    name,
    quantity: clampInt(quantity, 1, 99),
    dims: [clampInt(dims[0], 1, 240), clampInt(dims[1], 1, 240), clampInt(dims[2], 1, 240)],
    pounds: Math.max(1, Math.round(pounds) || 1),
    kind: (ITEM_KINDS as readonly string[]).includes(kind) ? (kind as ItemKind) : "box",
    source,
  };
}

/** A TV's size is its screen diagonal: work out width and height from it. */
export function tvDims(diagonal: number): Inches {
  return [Math.round(diagonal * 0.872), 3, Math.round(diagonal * 0.49)];
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Read a typed list into items with typical sizes.
 * `unknownWords` counts words the reader did not understand (brand names,
 * models): when it is above zero the AI sizing is worth asking.
 */
export function parseItems(text: string): { items: ListedItem[]; unknownWords: number } {
  const items: ListedItem[] = [];
  let unknownWords = 0;

  String(text)
    .split(/,|;|\n|\+|\band\b|&/i)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 12)
    .forEach((raw) => {
      let t = raw
        .toLowerCase()
        .replace(/[“”"]/g, " inch ")
        .replace(/\s+/g, " ")
        .trim();
      let quantity = 1;

      // "60 x 30 x 30": the customer's own size.
      const own = t.match(/(\d+(?:\.\d+)?)\s*(?:x|by|×)\s*(\d+(?:\.\d+)?)\s*(?:x|by|×)\s*(\d+(?:\.\d+)?)/);
      if (own) t = t.replace(own[0], " ");
      // "70 inch": a screen diagonal.
      const diagonal = t.match(/(\d{2,3})\s*-?\s*in(?:ch(?:es)?)?\b/);
      if (diagonal) t = t.replace(diagonal[0], " ");

      const count = t.match(/^\s*(\d{1,2})\s*(?:x\s+|×\s*)?(?=\D|$)/);
      if (count) {
        quantity = Number(count[1]);
        t = t.slice(count[0].length);
      } else {
        const first = t.trim().split(" ")[0];
        if (NUMBER_WORDS[first]) {
          quantity = NUMBER_WORDS[first];
          t = t.trim().slice(first.length);
        }
      }

      t = ` ${t
        .replace(/[^a-z0-9 ]/g, " ")
        .replace(/\s+/g, " ")
        .trim()} `;

      let best: CatalogItem | null = null;
      let bestKeyword = "";
      for (const item of CATALOG) {
        for (const keyword of item.keywords) {
          if (keyword.length > bestKeyword.length && new RegExp(`\\b${escapeRe(keyword)}(s|es)?\\b`).test(t)) {
            best = item;
            bestKeyword = keyword;
          }
        }
      }

      const scale = /\b(small|little|tiny|mini|compact|twin|kids?)\b/.test(t)
        ? 0.8
        : /\b(large|big|huge|king|xl|oversized)\b/.test(t)
          ? 1.25
          : 1;

      const leftover = (bestKeyword ? t.replace(new RegExp(`\\b${escapeRe(bestKeyword)}(s|es)?\\b`), " ") : t)
        .split(" ")
        .filter((w) => w && !FILLER.has(w) && !NUMBER_WORDS[w] && !/^\d+$/.test(w));

      if (best) {
        let dims: number[] = best.dims.map((n) => n * scale);
        let name = best.name;
        let source = "Typical size";
        const isSizedTv = best.id === "tv" && diagonal;
        if (isSizedTv) {
          dims = tvDims(Number(diagonal[1]));
          name = `${diagonal[1]} inch TV`;
          source = "From the screen size";
        } else if (scale !== 1) {
          name = `${scale < 1 ? "Small " : "Large "}${name.toLowerCase()}`;
        }
        if (own) {
          dims = [own[1], own[2], own[3]].map(Number);
          source = "Your size";
        }
        unknownWords += leftover.length;
        const pounds = best.pounds * (isSizedTv ? Number(diagonal[1]) / 55 : scale * scale);
        items.push(makeItem(name, quantity, dims, pounds, best.kind, source));
      } else {
        const name =
          raw
            .replace(/^\s*\d+\s*x?\s*/i, "")
            .trim()
            .slice(0, 40) || "Item";
        unknownWords += 2;
        items.push(
          makeItem(
            name.charAt(0).toUpperCase() + name.slice(1),
            quantity,
            own ? [own[1], own[2], own[3]].map(Number) : [36, 24, 24],
            40,
            "box",
            own ? "Your size" : "Our guess: check the size",
          ),
        );
      }
    });

  return { items, unknownWords };
}

/** Merge new items into a list: same name and size adds to the count. Capped at 30 lines. */
export function addItems(list: ListedItem[], incoming: ListedItem[]): ListedItem[] {
  const next = list.map((i) => ({ ...i }));
  for (const item of incoming) {
    const same = next.find((m) => m.name === item.name && m.dims.join() === item.dims.join());
    if (same) same.quantity = Math.min(99, same.quantity + item.quantity);
    else next.push({ ...item });
  }
  return next.slice(0, 30);
}

/** Usable inside width of a dumpster, in feet. */
const INSIDE_WIDTH_FT = 7;
/** Packing grid cell, in feet. */
const CELL = 0.5;

/** One piece set down in the dumpster. Feet, measured from the middle of the floor. */
export type PlacedPiece = {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  /** Turned a quarter turn to fit. */
  rot: boolean;
  kind: ItemKind;
  name: string;
};

/**
 * Stack the pieces the way a person would: biggest first, each set down in the
 * lowest free spot, turned if that helps. Works on a half-foot grid of how high
 * the load is at each point. Returns where every piece ended up and the height
 * of the tallest stack in feet.
 */
export function packLayout(list: ListedItem[], size: DumpsterSize): { placed: PlacedPiece[]; top: number } {
  const nx = Math.floor((size.length - 0.7) / CELL);
  const nz = Math.round(INSIDE_WIDTH_FT / CELL);
  const heights = new Float32Array(nx * nz);
  const pieces: Array<{ dx: number; dy: number; dz: number; kind: ItemKind; name: string }> = [];
  const placed: PlacedPiece[] = [];

  for (const item of list) {
    const [l, w, h] = item.dims.map((n) => n / 12);
    // Furniture that sits upright stays upright; everything else is laid on its largest face.
    const upright = (["couch", "chair", "table"] as ItemKind[]).includes(item.kind) && h <= 4.2;
    let dims: [number, number, number];
    if (upright) dims = [Math.max(l, w), h, Math.min(l, w)];
    else {
      const sorted = [l, w, h].sort((p, q) => q - p);
      dims = [sorted[0], sorted[2], sorted[1]];
    }
    for (let i = 0; i < item.quantity && pieces.length < 90; i++) {
      pieces.push({ dx: dims[0], dy: dims[1], dz: dims[2], kind: item.kind, name: item.name });
    }
  }
  pieces.sort((a, b) => b.dx * b.dy * b.dz - a.dx * a.dy * a.dz);

  let top = 0;
  for (const piece of pieces) {
    let best: { base: number; ix: number; iz: number; cx: number; cz: number; turned: boolean } | null = null;
    scan: for (const turned of [false, true]) {
      if (turned && (piece.dx > nz * CELL + 0.01 || Math.abs(piece.dx - piece.dz) < 0.26)) continue;
      const along = turned ? piece.dz : piece.dx;
      const across = turned ? piece.dx : piece.dz;
      const cx = Math.max(1, Math.min(nx, Math.ceil(along / CELL - 0.02)));
      const cz = Math.max(1, Math.min(nz, Math.ceil(across / CELL - 0.02)));
      for (let ix = 0; ix + cx <= nx; ix++) {
        for (let iz = 0; iz + cz <= nz; iz++) {
          let base = 0;
          const limit = best ? best.base - 0.001 : Infinity;
          for (let i = ix; i < ix + cx && base < limit; i++) {
            for (let j = iz; j < iz + cz; j++) {
              const v = heights[i * nz + j];
              if (v > base) {
                base = v;
                if (base >= limit) break;
              }
            }
          }
          if (base < limit) {
            best = { base, ix, iz, cx, cz, turned };
            if (base < 0.001) break scan;
          }
        }
      }
    }
    if (!best) continue;
    for (let i = best.ix; i < best.ix + best.cx; i++) {
      for (let j = best.iz; j < best.iz + best.cz; j++) heights[i * nz + j] = best.base + piece.dy;
    }
    top = Math.max(top, best.base + piece.dy);
    placed.push({
      ...piece,
      x: (best.ix + best.cx / 2 - nx / 2) * CELL,
      z: (best.iz + best.cz / 2 - nz / 2) * CELL,
      y: best.base + piece.dy / 2,
      rot: best.turned,
    });
  }
  return { placed, top };
}

/** Height of the tallest stack in feet. */
export function packHeight(list: ListedItem[], size: DumpsterSize): number {
  return packLayout(list, size).top;
}

/** Allow a hair over the rim before calling it too tall. */
const RIM_TOLERANCE_FT = 0.1;

/** True when the listed pieces would stack above the rim of this size. */
export function sticksOut(list: ListedItem[], size: DumpsterSize): boolean {
  return list.length > 0 && packHeight(list, size) > size.height + RIM_TOLERANCE_FT;
}

export type ItemTotals = { pieces: number; cubicFeet: number; pounds: number };

export function itemTotals(list: ListedItem[]): ItemTotals {
  let cubicFeet = 0;
  let pounds = 0;
  let pieces = 0;
  for (const item of list) {
    cubicFeet += (item.quantity * item.dims[0] * item.dims[1] * item.dims[2]) / 1728;
    pounds += item.quantity * item.pounds;
    pieces += item.quantity;
  }
  return { pieces, cubicFeet, pounds };
}

/** Turn an item list into a debris estimate, including the smallest size the pieces fit in. */
export function itemsEstimate(list: ListedItem[]): Estimate {
  const { cubicFeet, pounds } = itemTotals(list);
  const fits = list.length ? HELPER_SIZES.find((s) => !sticksOut(list, s)) : undefined;
  return {
    // 10% extra because furniture never packs perfectly.
    volume: (cubicFeet / 27) * 1.1,
    tons: pounds / 2000,
    heavy: false,
    list: list.slice(),
    minYards: fits ? fits.yd : list.length ? HELPER_SIZES[HELPER_SIZES.length - 1].yd : 0,
  };
}

/** "2 × Couch" */
export function itemLabel(item: ListedItem): string {
  return `${item.quantity > 1 ? `${item.quantity} × ` : ""}${item.name}`;
}
