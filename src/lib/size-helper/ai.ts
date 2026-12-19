/**
 * Calls to the two Claude-backed Supabase edge functions used by the size
 * helper. Both return null on any failure (function not deployed, no API key,
 * rate limit, timeout) so the page can fall back to its built-in estimate.
 */
import { supabase } from "@/integrations/supabase/client";
import { makeItem, type ListedItem } from "@/lib/size-helper/items";

export type AiEstimate = {
  cubicYards: number;
  tons: number;
  heavy: boolean;
  items: string[];
  summary: string;
};

export const MAX_DESCRIPTION_CHARS = 600;
export const MAX_ITEM_TEXT_CHARS = 300;

/** Read whatever came back and keep only a well-formed estimate. */
export function readEstimate(data: unknown): AiEstimate | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (typeof d.cubicYards !== "number" || !Number.isFinite(d.cubicYards) || d.cubicYards <= 0) return null;
  return {
    cubicYards: Math.min(400, d.cubicYards),
    tons: typeof d.tons === "number" && Number.isFinite(d.tons) ? Math.min(200, Math.max(0, d.tons)) : 0,
    heavy: d.heavy === true,
    items: Array.isArray(d.items) ? d.items.slice(0, 6).map((s) => String(s).slice(0, 90)) : [],
    summary: typeof d.summary === "string" ? d.summary.slice(0, 200) : "",
  };
}

/** Read whatever came back and keep only well-formed items. */
export function readItems(data: unknown): ListedItem[] | null {
  if (!data || typeof data !== "object") return null;
  const list = (data as { items?: unknown }).items;
  if (!Array.isArray(list) || list.length === 0) return null;
  return list.slice(0, 12).map((raw) => {
    const a = (raw ?? {}) as Record<string, unknown>;
    return makeItem(
      String(a.name || "Item").slice(0, 40),
      Number(a.quantity),
      [Number(a.lengthIn), Number(a.widthIn), Number(a.heightIn)],
      Number(a.pounds),
      String(a.kind),
      "AI estimate",
    );
  });
}

/** Describe a project in words, with an optional photo (a data: URL). */
export async function fetchAiEstimate(description: string, image?: string | null): Promise<AiEstimate | null> {
  try {
    const { data, error } = await supabase.functions.invoke("size-estimate", {
      body: { description: description.slice(0, MAX_DESCRIPTION_CHARS), ...(image ? { image } : {}) },
      timeout: 30_000,
    });
    return error ? null : readEstimate(data);
  } catch {
    return null;
  }
}

/** Size a typed list of items, including brands and models the built-in reader does not know. */
export async function fetchAiItems(text: string): Promise<ListedItem[] | null> {
  try {
    const { data, error } = await supabase.functions.invoke("size-items", {
      body: { text: text.slice(0, MAX_ITEM_TEXT_CHARS) },
      timeout: 20_000,
    });
    return error ? null : readItems(data);
  } catch {
    return null;
  }
}

/** Shrink a photo in the browser so the upload stays small. Returns a JPEG data: URL. */
export async function shrinkPhoto(file: File, maxSide = 1280): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}
