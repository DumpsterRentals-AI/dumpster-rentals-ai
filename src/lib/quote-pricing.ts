import { business } from "@/config/business";
import { supabase } from "@/integrations/supabase/client";
import { fetchSizeOptions } from "@/lib/booking";
import { haversineMiles } from "@/lib/geo";

export type SizeQuote = { size_yards: number; min_price: number };

export type ZipPricingResult = {
  sizes: SizeQuote[];
  pricingZip: string;
  estimated: boolean;
  referenceCity?: string;
};

type Coordinates = { lat: number; lng: number };

function aggregateMinPriceBySize(
  rows: Array<{ size_yards: number | null; sell_price: number | string | null }> | null
): SizeQuote[] {
  const sizeMap = new Map<number, number>();
  rows?.forEach((row) => {
    if (row.size_yards != null && row.sell_price != null) {
      const price = Number(row.sell_price);
      const current = sizeMap.get(row.size_yards);
      if (current === undefined || price < current) {
        sizeMap.set(row.size_yards, price);
      }
    }
  });
  return Array.from(sizeMap.entries())
    .map(([size_yards, min_price]) => ({ size_yards, min_price }))
    .sort((a, b) => a.size_yards - b.size_yards);
}

async function fetchPricingRows(zip: string, dbDebrisTypes: string[]) {
  const { data: filteredPricing } = await supabase
    .from("pricing_public")
    .select("size_yards, sell_price")
    .eq("zip_code", zip)
    .in("debris_type", dbDebrisTypes)
    .order("size_yards", { ascending: true });

  if (filteredPricing?.length) {
    return filteredPricing;
  }

  const { data: zipPricing } = await supabase
    .from("pricing_public")
    .select("size_yards, sell_price")
    .eq("zip_code", zip)
    .order("size_yards", { ascending: true });

  return zipPricing;
}

async function getPricedZipCodes(): Promise<Set<string>> {
  const { data } = await supabase.from("pricing_public").select("zip_code");
  return new Set(
    data?.map((row) => row.zip_code).filter((zip): zip is string => Boolean(zip)) ?? []
  );
}

async function getTargetCoordinates(zip: string): Promise<Coordinates | null> {
  const { data } = await supabase
    .from("service_areas")
    .select("latitude, longitude")
    .eq("zip_code", zip)
    .maybeSingle();

  if (data?.latitude != null && data?.longitude != null) {
    return { lat: Number(data.latitude), lng: Number(data.longitude) };
  }
  return null;
}

async function findNearestPricedZip(
  requestedZip: string,
  pricedZips: Set<string>
): Promise<{ zip: string; city: string } | null> {
  if (pricedZips.size === 0) {
    return null;
  }

  const targetCoords = await getTargetCoordinates(requestedZip);

  if (targetCoords) {
    const { data: pricedAreas } = await supabase
      .from("service_areas")
      .select("zip_code, city, latitude, longitude")
      .in("zip_code", Array.from(pricedZips))
      .not("latitude", "is", null)
      .not("longitude", "is", null);

    let nearest: { zip: string; city: string } | null = null;
    let nearestDistance = Infinity;

    pricedAreas?.forEach((area) => {
      if (!area.zip_code || area.zip_code === requestedZip) {
        return;
      }
      const distance = haversineMiles(
        targetCoords.lat,
        targetCoords.lng,
        Number(area.latitude),
        Number(area.longitude)
      );
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = { zip: area.zip_code, city: area.city };
      }
    });

    if (nearest) {
      return nearest;
    }
  }

  const { data: targetZip } = await supabase
    .from("service_zip_codes")
    .select("zip, city, county")
    .eq("zip", requestedZip)
    .maybeSingle();

  if (targetZip?.city) {
    const { data: cityZips } = await supabase
      .from("service_zip_codes")
      .select("zip, city")
      .eq("city", targetZip.city);

    const sameCity = cityZips?.find(
      (row) => row.zip !== requestedZip && pricedZips.has(row.zip)
    );
    if (sameCity) {
      return { zip: sameCity.zip, city: sameCity.city };
    }
  }

  if (targetZip?.county) {
    const { data: countyZips } = await supabase
      .from("service_zip_codes")
      .select("zip, city")
      .eq("county", targetZip.county);

    const sameCounty = countyZips?.find((row) => pricedZips.has(row.zip));
    if (sameCounty) {
      return { zip: sameCounty.zip, city: sameCounty.city };
    }
  }

  const requestedNumeric = Number.parseInt(requestedZip, 10);
  let closestZip: string | null = null;
  let closestDiff = Infinity;

  for (const pricedZip of pricedZips) {
    const diff = Math.abs(Number.parseInt(pricedZip, 10) - requestedNumeric);
    if (diff < closestDiff) {
      closestDiff = diff;
      closestZip = pricedZip;
    }
  }

  if (!closestZip) {
    return null;
  }

  const { data: closestCity } = await supabase
    .from("service_zip_codes")
    .select("city")
    .eq("zip", closestZip)
    .maybeSingle();

  return { zip: closestZip, city: closestCity?.city ?? closestZip };
}

export async function getZipPricing(
  zip: string,
  dbDebrisTypes: string[]
): Promise<ZipPricingResult | null> {
  const directRows = await fetchPricingRows(zip, dbDebrisTypes);
  const directSizes = aggregateMinPriceBySize(directRows);

  if (directSizes.length > 0) {
    return { sizes: directSizes, pricingZip: zip, estimated: false };
  }

  const pricedZips = await getPricedZipCodes();
  const nearest = await findNearestPricedZip(zip, pricedZips);
  if (!nearest) {
    return null;
  }

  const estimatedRows = await fetchPricingRows(nearest.zip, dbDebrisTypes);
  const estimatedSizes = aggregateMinPriceBySize(estimatedRows);

  if (estimatedSizes.length === 0) {
    return null;
  }

  return {
    sizes: estimatedSizes,
    pricingZip: nearest.zip,
    estimated: true,
    referenceCity: nearest.city,
  };
}

/** One size on a quote, and whether the booking page takes an order for it. */
export type QuotedSize = SizeQuote & { bookable: boolean };

export type Quote = Omit<ZipPricingResult, "sizes"> & { sizes: QuotedSize[] };

/**
 * The quote a customer is shown: a price per size, and whether each size can
 * be ordered online in this ZIP.
 *
 * The booking page takes an order only for a size it has a price for in the
 * exact ZIP, and the payment check holds it to that price. A price borrowed
 * from a nearby ZIP is an estimate, not something to book against. So this
 * asks the booking page's own list: a size on it is bookable, and is quoted at
 * the price the booking page will charge. Any other size is not bookable.
 */
export async function getQuote(zip: string, dbDebrisTypes: string[]): Promise<Quote | null> {
  const pricing = await getZipPricing(zip, dbDebrisTypes);
  if (!pricing) {
    return null;
  }

  const options = await fetchSizeOptions(zip);
  const sizes = pricing.sizes.map((quoted) => {
    const option = options.find((o) => o.size_yards === quoted.size_yards);
    return option
      ? { size_yards: quoted.size_yards, min_price: Number(option.base_price), bookable: true }
      : { ...quoted, bookable: false };
  });
  return { ...pricing, sizes };
}

/** A ready-to-send email asking to book a size that can't be ordered online. */
export function emailToBookHref(request: {
  zip: string;
  sizeYards: number;
  price: number;
  street: string;
  wasteTypes: string[];
}): string {
  const subject = `Booking request: ${request.sizeYards} yard dumpster in ${request.zip}`;
  const body = [
    `I'd like to book a ${request.sizeYards} yard dumpster.`,
    "",
    `Delivery address: ${[request.street, request.zip].filter(Boolean).join(", ")}`,
    `Waste type: ${request.wasteTypes.join(", ")}`,
    `Estimated price shown on the site: $${Math.round(request.price)}`,
    "",
    "My name and phone number:",
    "",
  ].join("\r\n");
  return `mailto:${business.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
