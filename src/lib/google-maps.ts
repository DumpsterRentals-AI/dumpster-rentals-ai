/// <reference types="google.maps" />
/**
 * Google Maps, loaded only when a customer reaches the placement tool or
 * starts typing a delivery address.
 *
 * The key is a browser key: it ships to every visitor, so it must be locked to
 * this site's address in the Google Cloud console. Without a key the site
 * falls back to the measured driveway checker and never calls Google.
 */

import type { LatLng } from "@/lib/map-placement";

const KEY = String(import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? "").trim();

/** True when the site has a Google Maps key, so the satellite view can be offered. */
export const hasMapsKey = KEY.length > 0;

let loading: Promise<typeof google.maps> | null = null;
let refused = false;
const refusedListeners = new Set<() => void>();

/** True once Google has turned the key down (wrong key, wrong website or billing off). */
export const mapsRefused = () => refused;

/** Be told when Google turns the key down. Returns a function that stops listening. */
export function onMapsRefused(listener: () => void): () => void {
  refusedListeners.add(listener);
  return () => {
    refusedListeners.delete(listener);
  };
}

let base: Promise<void> | null = null;

/** Google's script itself, without any of its libraries. Each feature asks for the libraries it needs. */
function loadBase(): Promise<void> {
  if (!hasMapsKey) return Promise.reject(new Error("No map key is set."));
  if (base) return base;

  base = new Promise<void>((resolve, reject) => {
    const hooks = window as unknown as Record<string, unknown>;
    const ready = "__draMapsReady";

    hooks[ready] = () => resolve();
    // Google calls this by name when it rejects the key.
    hooks.gm_authFailure = () => {
      refused = true;
      refusedListeners.forEach((listener) => listener());
    };

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY)}&v=weekly&loading=async&callback=${ready}`;
    script.async = true;
    script.onerror = () => {
      base = null;
      script.remove();
      reject(new Error("The map could not be loaded."));
    };
    document.head.appendChild(script);
  });
  return base;
}

export function loadGoogleMaps(): Promise<typeof google.maps> {
  if (!hasMapsKey) return Promise.reject(new Error("No map key is set."));
  if (loading) return loading;

  loading = loadBase()
    .then(() =>
      Promise.all([
        google.maps.importLibrary("core"),
        google.maps.importLibrary("maps"),
        google.maps.importLibrary("geocoding"),
      ]),
    )
    .then(() => google.maps)
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

/** Google's address suggestions. Lighter than the map: the map itself is not loaded. */
export async function loadPlaces(): Promise<google.maps.PlacesLibrary> {
  await loadBase();
  return (await google.maps.importLibrary("places")) as google.maps.PlacesLibrary;
}

export type FoundAddress = {
  location: LatLng;
  /** The address as Google writes it. */
  label: string;
  /** House number and street, e.g. "925 Devonshire Cir". Empty when Google only found an area. */
  street: string;
  zip: string;
  /** False when Google found the street or town but not the building. */
  exact: boolean;
};

const BUILDING_TYPES = ["street_address", "premise", "subpremise"];

/** Look an address up. Returns null when there is no such place; throws when the lookup itself fails. */
export async function findAddress(address: string): Promise<FoundAddress | null> {
  const maps = await loadGoogleMaps();
  try {
    const { results } = await new maps.Geocoder().geocode({
      address,
      componentRestrictions: { country: "US" },
    });
    const hit = results[0];
    if (!hit) return null;
    const part = (type: string) => hit.address_components.find((c) => c.types.includes(type))?.short_name ?? "";
    return {
      location: { lat: hit.geometry.location.lat(), lng: hit.geometry.location.lng() },
      label: hit.formatted_address,
      street: [part("street_number"), part("route")].filter(Boolean).join(" "),
      zip: part("postal_code"),
      exact: hit.types.some((t) => BUILDING_TYPES.includes(t)),
    };
  } catch (error) {
    if ((error as { code?: string }).code === "ZERO_RESULTS") return null;
    throw error;
  }
}

/** The closest zoom that still has aerial photos at this spot, up to the zoom asked for. */
export async function closestZoom(at: LatLng, wanted: number): Promise<number> {
  try {
    const maps = await loadGoogleMaps();
    const result = await new maps.MaxZoomService().getMaxZoomAtLatLng(at);
    return result.status === "OK" ? Math.min(wanted, result.zoom) : wanted;
  } catch {
    return wanted;
  }
}
