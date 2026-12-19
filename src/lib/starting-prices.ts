/**
 * Live "starting at" prices: the lowest current price per size across our
 * service area, read from Supabase. Nothing here is hardcoded: if Supabase has
 * no price for a size, the page says so and asks for a ZIP instead.
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SIZE_YARDS } from "@/lib/dumpster-sizes";

export type StartingPrices = Record<number, number>;

/** Lowest price for one size, or null when that size has no pricing. */
async function lowestPrice(sizeYards: number): Promise<number | null> {
  const { data, error } = await supabase
    .from("pricing_public")
    .select("sell_price")
    .eq("size_yards", sizeYards)
    .not("sell_price", "is", null)
    .order("sell_price", { ascending: true })
    .limit(1);
  if (error) throw error;
  const price = Number(data?.[0]?.sell_price);
  return Number.isFinite(price) && price > 0 ? price : null;
}

export async function fetchStartingPrices(): Promise<StartingPrices> {
  const results = await Promise.all(SIZE_YARDS.map(async (yd) => [yd, await lowestPrice(yd)] as const));
  const prices: StartingPrices = {};
  for (const [yd, price] of results) if (price != null) prices[yd] = price;
  return prices;
}

/** Cached for ten minutes so every size card on a page shares one lookup. */
export function useStartingPrices() {
  return useQuery({
    queryKey: ["starting-prices"],
    queryFn: fetchStartingPrices,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
