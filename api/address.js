// GET /api/address?q=12000+gov&s=<session id>
// Returns { source: "google" | "osm", items: ["12000 Government Center Pkwy, Fairfax, VA 22035", ...] }
// for the delivery-address box. The page keeps working as a plain text box whenever this fails.
//
// Environment variables (set in the host, never in the page):
//   GOOGLE_MAPS_API_KEY  optional. With it, suggestions come from Google Places Autocomplete (New),
//                        which is billed per use. Without it, they come from Photon, a free
//                        OpenStreetMap search with no key and a fair-use limit.
const NOVA = { latitude: 38.85, longitude: -77.3 }; // bias results toward Northern Virginia
const PER_MINUTE = 40; // per visitor IP, per warm server instance (best effort)

const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > PER_MINUTE;
}

async function google(q, session, key) {
  const r = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: { "content-type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "suggestions.placePrediction.text.text" },
    body: JSON.stringify({
      input: q,
      includedRegionCodes: ["us"],
      includedPrimaryTypes: ["street_address", "premise", "subpremise"],
      locationBias: { circle: { center: NOVA, radius: 50000 } },
      ...(session ? { sessionToken: session } : {}),
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) throw new Error("google " + r.status);
  const j = await r.json();
  return (j.suggestions || []).map((s) => s.placePrediction?.text?.text).filter(Boolean).map((t) => t.replace(/, USA$/, ""));
}

async function photon(q) {
  const u = new URL("https://photon.komoot.io/api/");
  u.search = new URLSearchParams({ q, limit: "10", lang: "en", lat: String(NOVA.latitude), lon: String(NOVA.longitude) });
  const r = await fetch(u, { headers: { "user-agent": "dumpster-size-helper" }, signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error("photon " + r.status);
  const j = await r.json();
  const out = [];
  for (const f of j.features || []) {
    const p = f.properties || {};
    if (p.countrycode !== "US") continue;
    const street = p.street ? [p.housenumber, p.street].filter(Boolean).join(" ") : p.type === "street" ? p.name : "";
    if (!street) continue;
    const label = [street, p.city || p.town || p.village || p.county, [p.state, p.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    if (!out.includes(label)) out.push(label);
  }
  return out;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Use GET" });
  }
  const q = typeof req.query?.q === "string" ? req.query.q.trim().slice(0, 120) : "";
  const session = typeof req.query?.s === "string" && /^[\w-]{8,64}$/.test(req.query.s) ? req.query.s : "";
  if (q.length < 4) return res.status(200).json({ source: "none", items: [] });

  const ip = String(req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
  if (limited(ip)) return res.status(429).json({ error: "Too many lookups. Type the address in full." });

  const key = process.env.GOOGLE_MAPS_API_KEY;
  try {
    if (key) return res.status(200).json({ source: "google", items: (await google(q, session, key)).slice(0, 5) });
  } catch (err) {
    console.error("address:", err.message); // fall through to the free search
  }
  try {
    return res.status(200).json({ source: "osm", items: (await photon(q)).slice(0, 5) });
  } catch (err) {
    console.error("address:", err.message);
    return res.status(502).json({ error: "Address lookup is unavailable." });
  }
}
