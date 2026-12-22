import { DEFAULT_WASTE_TYPE } from "@/lib/debris-types";
import { supabase } from "@/integrations/supabase/client";
import { fetchOrderBrief } from "@/lib/payments";

export const PROJECT_TYPES = [
  { value: "residential", label: "Residential" },
  { value: "commercial", label: "Commercial" },
  { value: "construction", label: "Construction" },
  { value: "roofing", label: "Roofing" },
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number]["value"];

export const TIME_PREFERENCES = [
  { value: "any", label: "Any time" },
  { value: "morning", label: "Morning (7am – 12pm)" },
  { value: "afternoon", label: "Afternoon (12pm – 5pm)" },
] as const;

/** How long the customer expects to keep the dumpster. Saved with the order as a note. */
export const KEEP_DAY_OPTIONS = [7, 10, 14] as const;

export const DEADLINE_OPTIONS = [
  "Contractor starts that day",
  "Moving or closing date",
  "Event at the property",
  "HOA or city time limit",
] as const;

export const CUSTOMER_TYPES = ["Homeowner", "Contractor"] as const;
export type CustomerType = (typeof CUSTOMER_TYPES)[number];

/** What the customer agrees to about the drop spot before ordering. */
export const SPOT_CLEAR_TEXT =
  "The spot I chose will be clear and reachable on delivery day, and the driver may set the dumpster in the closest safe place if it isn't.";

export type OrderNoteExtras = {
  /** Free-text placement notes typed by the customer or filled by the fit checker. */
  placementNotes?: string;
  keepDays?: number | null;
  /** Rental days included in the price, to show whether the customer wants longer. */
  includedDays?: number | null;
  deadline?: string;
  customerType?: string;
  spotConfirmedClear?: boolean;
  /** Labels of restricted items the customer flagged in the size helper. */
  flaggedItems?: string[];
  /** One-line load estimate from the size helper. */
  loadSummary?: string;
};

/**
 * Fold the extra booking answers into the order's placement notes, so the
 * dispatcher and driver see them without a database change.
 */
export function buildOrderNotes(extras: OrderNoteExtras): string {
  const lines: string[] = [];
  const notes = extras.placementNotes?.trim();
  if (notes) lines.push(notes);

  const details: string[] = [];
  if (extras.customerType) details.push(`Customer type: ${extras.customerType}`);
  if (extras.keepDays) {
    const included = extras.includedDays;
    const longer = included != null && extras.keepDays > included;
    details.push(
      `Expects to keep it: about ${extras.keepDays} days${
        longer ? ` (price includes ${included}; confirm extra days)` : ""
      }`,
    );
  }
  if (extras.deadline?.trim()) details.push(`Deadline: ${extras.deadline.trim()}`);
  if (extras.loadSummary?.trim()) details.push(`Load estimate: ${extras.loadSummary.trim()}`);
  if (extras.flaggedItems?.length) details.push(`Customer flagged: ${extras.flaggedItems.join("; ")}`);
  if (extras.spotConfirmedClear) details.push("Customer confirmed the spot will be clear and reachable");

  if (details.length) {
    if (lines.length) lines.push("");
    lines.push("Booking details:", ...details.map((d) => `- ${d}`));
  }
  return lines.join("\n");
}

/** Key used to pass the size helper's plan to the booking page in this browser tab. */
export const HELPER_HANDOFF_KEY = "dra-size-helper-plan";

/** The plan the size helper hands to the booking page. */
export type HelperHandoff = {
  sizeYards: number;
  /** One of the booking project types. */
  projectType?: ProjectType;
  placementNotes?: string;
  streetPlacement?: boolean;
  /** Street address the customer looked up on the satellite view, to save retyping it. */
  address?: string;
  flaggedItems?: string[];
  loadSummary?: string;
  /** Waste types to pre-tick on the booking form. */
  debris?: string[];
};

export function saveHelperHandoff(plan: HelperHandoff): void {
  try {
    sessionStorage.setItem(HELPER_HANDOFF_KEY, JSON.stringify(plan));
  } catch {
    // Private browsing can block storage. The size still travels in the link.
  }
}

export function readHelperHandoff(): HelperHandoff | null {
  try {
    const raw = sessionStorage.getItem(HELPER_HANDOFF_KEY);
    if (!raw) return null;
    const plan = JSON.parse(raw) as HelperHandoff;
    return plan && typeof plan.sizeYards === "number" ? plan : null;
  } catch {
    return null;
  }
}

export interface SizeOption {
  size_yards: number;
  base_price: number;
  tax_rate: number;
  rental_period_days: number | null;
  tonnage_included: number | null;
  tonnage_overage_rate: number | null;
  /** Dollars per day past the rental period. */
  rental_period_overage?: number | null;
  pricing_id: string | null;
}

export interface PricingBreakdown {
  basePrice: number;
  taxRate: number;
  taxAmount: number;
  total: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Derive the customer-facing price breakdown from a base price and tax rate. */
export function computePricing(basePrice: number, taxRate: number): PricingBreakdown {
  const safeBase = Math.max(0, Number(basePrice) || 0);
  const safeRate = Math.max(0, Number(taxRate) || 0);
  const taxAmount = round2(safeBase * safeRate);
  return { basePrice: round2(safeBase), taxRate: safeRate, taxAmount, total: round2(safeBase + taxAmount) };
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const formatCurrency = (n: number): string => currency.format(Number(n) || 0);

/** Check whether a 5-digit ZIP is within the active service footprint. */
export async function isServiceable(zip: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("service_zip_codes")
    .select("zip")
    .eq("zip", zip)
    .limit(1);
  if (error) throw error;
  return !!data && data.length > 0;
}

/**
 * Load the bookable dumpster sizes for a ZIP, collapsing the priced rows to the
 * lowest available price per size (mirrors the public quote engine).
 */
export async function fetchSizeOptions(zip: string): Promise<SizeOption[]> {
  const { data, error } = await supabase
    .from("quote_engine_results")
    .select(
      "id,size_yards,sell_price,tax_rate,rental_period_days,rental_period_overage,tonnage_included,tonnage_overage_rate",
    )
    .eq("zip_code", zip)
    .order("size_yards", { ascending: true });
  if (error) throw error;

  const bySize = new Map<number, SizeOption>();
  for (const row of data ?? []) {
    if (row.size_yards == null || row.sell_price == null) continue;
    const existing = bySize.get(row.size_yards);
    if (!existing || row.sell_price < existing.base_price) {
      bySize.set(row.size_yards, {
        size_yards: row.size_yards,
        base_price: row.sell_price,
        tax_rate: row.tax_rate ?? 0,
        rental_period_days: row.rental_period_days ?? null,
        tonnage_included: row.tonnage_included ?? null,
        tonnage_overage_rate: row.tonnage_overage_rate ?? null,
        rental_period_overage: row.rental_period_overage ?? null,
        pricing_id: row.id ?? null,
      });
    }
  }
  return Array.from(bySize.values()).sort((a, b) => a.size_yards - b.size_yards);
}

export interface BookingSubmission {
  zip: string;
  city?: string | null;
  state?: string | null;
  size: SizeOption;
  debrisTypes: string[];
  projectType: ProjectType;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  companyName?: string;
  address: string;
  deliveryDate: string;
  timePreference?: string;
  placementNotes?: string;
  streetPermitNeeded: boolean;
}

export interface OrderResult {
  /** The saved order's id, used to open its payment page. */
  orderId: string | null;
  orderNumber: string;
  total: number;
  /**
   * The secret saved with the order. Only the browser that placed the order
   * holds it, and the payment page is opened only for whoever sends it back.
   * Null when the order was saved without one, so it can't be paid online.
   */
  checkoutToken: string | null;
}

/** A fresh random id. Null when this browser can't make a safe random value. */
export function randomUuid(): string | null {
  const c = typeof crypto !== "undefined" ? crypto : null;
  if (!c) return null;
  if (typeof c.randomUUID === "function") return c.randomUUID();
  if (typeof c.getRandomValues !== "function") return null;
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Did the database refuse the order only because it has no column for the secret yet? */
export function tokenColumnMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (error.code === "PGRST204" || error.code === "42703") && (error.message ?? "").includes("checkout_token");
}

/**
 * Persist a booking: record the converted lead, then create the order.
 *
 * The public key can write these two tables but not read them, so both ids are
 * made here rather than read back. The order also gets a secret; its number
 * and total are then fetched through a lookup that answers only for that
 * secret (see `fetchOrderBrief`).
 */
export async function submitBooking(s: BookingSubmission): Promise<OrderResult> {
  const pricing = computePricing(s.size.base_price, s.size.tax_rate);
  const debris = s.debrisTypes.length ? s.debrisTypes.join(", ") : DEFAULT_WASTE_TYPE;
  const quoteId = randomUuid() ?? undefined;

  const { error: quoteError } = await supabase.from("quote_requests").insert({
    ...(quoteId ? { id: quoteId } : {}),
    zip_code: s.zip,
    debris_type: debris,
    size_yards: s.size.size_yards,
    quoted_price: pricing.total,
    project_type: s.projectType,
    customer_name: s.customerName,
    customer_phone: s.customerPhone,
    customer_email: s.customerEmail || null,
  });
  if (quoteError) throw quoteError;

  const order = {
    customer_name: s.customerName,
    customer_phone: s.customerPhone,
    customer_email: s.customerEmail || null,
    company_name: s.companyName || null,
    address: s.address,
    city: s.city || null,
    state: s.state || null,
    zip_code: s.zip,
    debris_type: debris,
    project_type: s.projectType,
    size_yards: s.size.size_yards,
    base_price: s.size.base_price,
    tax_amount: pricing.taxAmount,
    total_est: pricing.total,
    delivery_date: s.deliveryDate,
    time_preference: s.timePreference || null,
    placement_notes: s.placementNotes || null,
    street_permit_needed: s.streetPermitNeeded,
    ...(s.size.rental_period_days != null ? { rental_days: s.size.rental_period_days } : {}),
    tonnage_included: s.size.tonnage_included,
    tonnage_overage_rate: s.size.tonnage_overage_rate,
    pricing_id: s.size.pricing_id,
    ...(quoteId ? { quote_request_id: quoteId } : {}),
    source: "website",
  };
  const orderId = randomUuid();
  const save = (token: string | null) =>
    supabase
      .from("orders")
      .insert({ ...(orderId ? { id: orderId } : {}), ...order, ...(token ? { checkout_token: token } : {}) });

  // Without an id of our own there is nothing to look the order up by, so no secret either.
  let checkoutToken = orderId ? randomUuid() : null;
  let { error } = await save(checkoutToken);
  // A database that has no column for the secret yet still takes the order. It just can't be paid online.
  if (error && checkoutToken && tokenColumnMissing(error)) {
    checkoutToken = null;
    ({ error } = await save(null));
  }
  if (error) throw error;

  // The order is saved. Nothing below may fail the booking, or the customer would place it twice.
  const brief = orderId
    ? ((await fetchOrderBrief(orderId, checkoutToken)) ?? (await fetchOrderBrief(orderId, checkoutToken)))
    : null;

  return {
    orderId,
    orderNumber: brief?.orderNumber ?? "PENDING",
    total: brief?.total ?? pricing.total,
    checkoutToken,
  };
}
