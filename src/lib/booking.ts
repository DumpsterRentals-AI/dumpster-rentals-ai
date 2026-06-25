import { supabase } from "@/integrations/supabase/client";
import { getZipPricing } from "@/lib/quote-pricing";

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

export interface SizeOption {
  size_yards: number;
  base_price: number;
  tax_rate: number;
  rental_period_days: number | null;
  tonnage_included: number | null;
  tonnage_overage_rate: number | null;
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
      "id,size_yards,sell_price,tax_rate,rental_period_days,tonnage_included,tonnage_overage_rate",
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
        pricing_id: row.id ?? null,
      });
    }
  }
  return Array.from(bySize.values()).sort((a, b) => a.size_yards - b.size_yards);
}

export interface SizeOptionsResult {
  options: SizeOption[];
  estimated: boolean;
  pricingZip: string;
  referenceCity?: string;
}

/** Load sizes for a ZIP, falling back to the nearest priced ZIP when needed. */
export async function fetchSizeOptionsWithFallback(zip: string): Promise<SizeOptionsResult> {
  const direct = await fetchSizeOptions(zip);
  if (direct.length > 0) {
    return { options: direct, estimated: false, pricingZip: zip };
  }

  const pricing = await getZipPricing(zip, [
    "constructionDebris",
    "yardWaste",
    "roofingMaterials",
  ]);
  if (!pricing?.sizes.length) {
    return { options: [], estimated: false, pricingZip: zip };
  }

  const { data: taxRow } = await supabase
    .from("service_areas")
    .select("tax_rate")
    .eq("zip_code", pricing.pricingZip)
    .maybeSingle();

  const taxRate = taxRow?.tax_rate ?? 0;
  const options: SizeOption[] = pricing.sizes.map((row) => ({
    size_yards: row.size_yards,
    base_price: row.min_price,
    tax_rate: taxRate,
    rental_period_days: null,
    tonnage_included: null,
    tonnage_overage_rate: null,
    pricing_id: null,
  }));

  return {
    options,
    estimated: pricing.estimated,
    pricingZip: pricing.pricingZip,
    referenceCity: pricing.referenceCity,
  };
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
  orderNumber: string;
  total: number;
}

/**
 * Persist a booking: record the converted lead, then create the order. The
 * `quote_requests` id is generated client-side because the public role cannot
 * read that table back; the order is the only row we read back (anon SELECT is
 * permitted on `orders`).
 */
export async function submitBooking(s: BookingSubmission): Promise<OrderResult> {
  const pricing = computePricing(s.size.base_price, s.size.tax_rate);
  const debris = s.debrisTypes.length ? s.debrisTypes.join(", ") : "General Waste";
  const quoteId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : undefined;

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

  const { data, error } = await supabase
    .from("orders")
    .insert({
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
    })
    .select("order_number,total_est")
    .single();
  if (error) throw error;

  return { orderNumber: data.order_number ?? "PENDING", total: data.total_est };
}
