/**
 * The addresses this site is served from. After paying, a customer is only
 * ever sent back to one of these, so a payment link cannot be used to bounce
 * someone to another website.
 *
 * Add a new city domain here, or list it in the CHECKOUT_ALLOWED_ORIGINS
 * secret (comma separated) without changing code.
 */
export const SITE_HOSTS = [
  "dumpsterrentals.ai",
  "dumpsterrentalsai.vercel.app",
  "dumpsterrentalsai-waste-ent.vercel.app",
  "dumpsterrentalsai-git-main-waste-ent.vercel.app",
  "stafforddumpsterrental.com",
  "princewilliamdumpsterrental.com",
  "fredcodumpsterrental.com",
  "viennadumpsterrental.com",
  "winchesterdumpstars.com",
  "leesburgdumpsters.com",
  "washdcdumpsterrental.com",
  "roundhilldumpsterrental.com",
  "purcellvilledumpsterrental.com",
  "charlestowndumpsterrental.com",
  "chantillydumpsterrental.com",
  "centrevilledumpsterrental.com",
  "restondumpsterrental.com",
  "herndondumpsterrental.com",
  "fredericksburgdumpster.com",
  "haymarketdumpsterrental.com",
];

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");

/** Hosts named in the CHECKOUT_ALLOWED_ORIGINS secret: "example.com, https://other.example". */
function extraHosts(extra: string): string[] {
  return extra
    .split(/[\s,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      try {
        return bare(new URL(entry.includes("://") ? entry : `https://${entry}`).hostname);
      } catch {
        return "";
      }
    })
    .filter(Boolean);
}

/**
 * The site address to send a customer back to, or null when the address is
 * not one of ours. Only https is accepted, apart from a developer's own
 * machine.
 */
export function allowedOrigin(origin: unknown, extra = ""): string | null {
  if (typeof origin !== "string" || origin.length > 200) return null;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;

  if (url.protocol === "http:") return LOCAL_HOSTS.includes(url.hostname) ? url.origin : null;
  if (url.protocol !== "https:") return null;

  const host = bare(url.hostname);
  return SITE_HOSTS.includes(host) || extraHosts(extra).includes(host) ? url.origin : null;
}
