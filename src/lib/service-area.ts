/**
 * How many ZIP codes we deliver to right now, counted live from Supabase.
 * Nothing is hardcoded: if the count can't be read, pages simply leave it out.
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export async function fetchServiceZipCount(): Promise<number | null> {
  const { count, error } = await supabase
    .from("service_zip_codes")
    .select("zip", { count: "exact", head: true });
  if (error) throw error;
  return count && count > 0 ? count : null;
}

/** Cached for ten minutes: the service area changes rarely. */
export function useServiceZipCount() {
  return useQuery({
    queryKey: ["service-zip-count"],
    queryFn: fetchServiceZipCount,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
