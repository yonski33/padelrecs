// Which blog domains may be review sources, per site schema (owner 2026-11-28): db/allowed-blog-domains.json lists the vetted
// ones, db/banned-domains.json the banned ones. A host matches a listed domain or any subdomain of it (www., newsletter.).
import allowed from "../db/allowed-blog-domains.json";
import banned from "../db/banned-domains.json";

const lists = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k, v]) => !k.startsWith("_") && Array.isArray(v))) as Record<string, string[]>;
const ALLOWED = lists(allowed), BANNED = lists(banned);
export const hostOf = (url: string) => { try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ""); } catch { return null; } };
const on = (host: string, domains: string[] | undefined) => !!domains?.some(d => host === d || host.endsWith(`.${d}`));

/** Sites with a vetted list; a site without one is not checked (no blog reviews vetted there yet). */
export const vettedSchemas = () => Object.keys(ALLOWED);
export function blogDomainVerdict(schema: string, url: string): "allowed" | "banned" | "unvetted" | "unchecked" {
  const h = hostOf(url);
  if (h && on(h, BANNED[schema])) return "banned";
  if (!ALLOWED[schema]) return "unchecked";
  return h && on(h, ALLOWED[schema]) ? "allowed" : "unvetted";
}
