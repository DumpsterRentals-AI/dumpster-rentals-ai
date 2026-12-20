/**
 * A stand-in for the Supabase client that answers from rows held in memory.
 *
 * It understands the query steps the site uses, so the real quote form and
 * the real booking page can be run against one pretend database and checked
 * against each other. Use it in a test file with:
 *
 *   vi.mock("@/integrations/supabase/client", () => import("@/test/fake-supabase"));
 */
type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;

let tables: Tables = {};

/** Rows the code under test tried to save, in order. */
export const writes: Array<{ table: string; row: Row }> = [];

export function setDatabase(next: Tables): void {
  tables = next;
  writes.length = 0;
}

function from(table: string) {
  let rows = [...(tables[table] ?? [])];
  const query = {
    select: () => query,
    eq(column: string, value: unknown) {
      rows = rows.filter((r) => r[column] === value);
      return query;
    },
    in(column: string, values: unknown[]) {
      rows = rows.filter((r) => values.includes(r[column]));
      return query;
    },
    // The site only ever asks for "not null".
    not(column: string) {
      rows = rows.filter((r) => r[column] != null);
      return query;
    },
    order(column: string, { ascending = true }: { ascending?: boolean } = {}) {
      rows = [...rows].sort((a, b) => (Number(a[column]) - Number(b[column])) * (ascending ? 1 : -1));
      return query;
    },
    limit(count: number) {
      rows = rows.slice(0, count);
      return query;
    },
    maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
    insert: async (row: Row) => {
      writes.push({ table, row });
      return { data: null, error: null };
    },
    then: <T>(done: (result: { data: Row[]; error: null }) => T) => Promise.resolve({ data: rows, error: null }).then(done),
  };
  return query;
}

export const supabase = {
  from,
  // Card payment is not set up in the pretend project.
  functions: { invoke: async () => ({ data: { enabled: false }, error: null }) },
  rpc: async () => ({ data: null, error: null }),
};

type Area = { zip: string; city: string; county?: string; lat?: number; lng?: number; serviced?: boolean };
type Price = { zip: string; size: number; price: number; debris?: string };

let nextId = 0;

/**
 * Build the tables from a short description. Both price views are filled from
 * the same prices, as they are in the real project, unless a test replaces one.
 */
export function database({ areas, prices }: { areas: Area[]; prices: Price[] }): Tables {
  const priceRows = prices.map((p) => ({
    id: `price-${++nextId}`,
    zip_code: p.zip,
    size_yards: p.size,
    sell_price: p.price,
    debris_type: p.debris ?? "constructionDebris",
    tax_rate: 0,
    rental_period_days: 10,
    tonnage_included: 1,
    tonnage_overage_rate: 95,
  }));
  return {
    service_zip_codes: areas
      .filter((a) => a.serviced !== false)
      .map((a) => ({ zip: a.zip, city: a.city, county: a.county ?? "Loudoun County", state: "VA" })),
    service_areas: areas
      .filter((a) => a.lat != null)
      .map((a) => ({ zip_code: a.zip, city: a.city, state: "VA", latitude: a.lat, longitude: a.lng, tax_rate: 0 })),
    pricing_public: priceRows,
    quote_engine_results: priceRows.map((r) => ({ ...r })),
  };
}

/**
 * A small copy of the real service area's shape: Leesburg 20175 and Paeonian
 * Springs 20129 have prices, Leesburg 20176 is serviced but has none, and
 * 22201 has prices but is not on the service list.
 */
export const loudoun = () =>
  database({
    areas: [
      { zip: "20175", city: "Leesburg", lat: 39.08, lng: -77.58 },
      { zip: "20176", city: "Leesburg", lat: 39.18, lng: -77.54 },
      { zip: "20129", city: "Paeonian Springs", lat: 39.16, lng: -77.61 },
      { zip: "22201", city: "Arlington", county: "Arlington County", lat: 38.89, lng: -77.09, serviced: false },
    ],
    prices: [
      { zip: "20175", size: 10, price: 520 },
      { zip: "20175", size: 20, price: 653 },
      { zip: "20175", size: 30, price: 724 },
      { zip: "20129", size: 10, price: 535 },
      { zip: "20129", size: 15, price: 580 },
      { zip: "20129", size: 20, price: 645 },
      { zip: "20129", size: 30, price: 695 },
      { zip: "22201", size: 10, price: 470 },
    ],
  });
