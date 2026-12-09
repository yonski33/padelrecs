// FragranceRecs' quick match (its home, catalogue and "Is it right for me?", 2026-12-10, the redesign port): what you wear it
// for, the season and whether it has to last all day, matched on what wearers and reviewers say about each fragrance (review
// tags and, once creator cards land, the reviewers' words per part, lib/fragrance-wire.ts). Pure and small, so the lists
// re-rank in the browser on every tap (instant filters) and tests feed plain objects. Shaped like SleepRecs'
// (lib/sleep-match.ts); the weights wait for the owner's yardstick check.
//   - how loved it is is the base (0.4); what you wear it for (0.3), the season (0.3) and Lasts all day (0.3) count only when
//     picked and backed;
//   - a part counts only with 2+ voices behind it (a tag or a reviewer's word each);
//   - a hard mismatch (Lasts all day picked and wearers say it fades fast) holds the % under "Worth a look" and sorts the row
//     after the rest; a softer one (wearers call it too loud for work, or keep it for the other season) under "Strong fit".

export type FragranceWear = "daily" | "office" | "date";
export type FragranceSeason = "summer" | "winter";
export type FragrancePicks = { wear: FragranceWear | null; season: FragranceSeason | null; lasting: boolean };
export const NO_FRAGRANCE_PICKS: FragrancePicks = { wear: null, season: null, lasting: false };
export const fragrancePickedAny = (p: FragrancePicks) => !!(p.wear || p.season || p.lasting);
/** The parts a fragrance is judged on (lib/niche/fragrance.ts tags, lib/thread/creators.ts FRAGRANCE_ATTRS). */
export type FragrancePart = "daily" | "office" | "date" | "summer" | "winter" | "lasting" | "value";
/** One fragrance's match inputs, as the page sends them to the browser: part → [score 0-100, voices]; `loved` 0-100 or null. */
export type FragranceWire = { id: string; category: string | null; loved: number | null; n: number; s: Partial<Record<FragrancePart, [number, number]>> };

export const WEARS: [FragranceWear, string][] = [["daily", "Every day"], ["office", "Work"], ["date", "Date night"]];
export const SEASONS: [FragranceSeason, string][] = [["summer", "Warm weather"], ["winter", "Cold weather"]];
/** What each use needs from a fragrance: its own part first, then the parts that matter most for it. */
const PARTS: Record<FragranceWear, [FragrancePart, number][]> = {
  daily: [["daily", 3], ["value", 1]],
  office: [["office", 3], ["daily", 1]],
  date: [["date", 3], ["lasting", 1]],
};
const W_LOVED = 0.4, W_WEAR = 0.3, W_SEASON = 0.3, HARD_CAP = 54, WARN_CAP = 74, MIN_VOICES = 2;
/** The other season, for the "kept for cold weather" catch. */
const OTHER: Record<FragranceSeason, FragranceSeason> = { summer: "winter", winter: "summer" };

const part = (w: FragranceWire, k: FragrancePart) => { const s = w.s[k]; return s && s[1] >= MIN_VOICES ? s[0] : null; };
function wearScore(w: FragranceWire, p: FragranceWear): number | null {
  let sum = 0, wt = 0;
  for (const [k, x] of PARTS[p]) { const s = part(w, k); if (s != null) { sum += s * x; wt += x; } }
  return wt ? sum / wt : null;
}

/** Why a fragrance can't be a strong fit for these picks: [hard reasons, softer warnings]. */
export function catches(w: FragranceWire, p: FragrancePicks): [string[], string[]] {
  const hard: string[] = [], warn: string[] = [];
  const lasting = part(w, "lasting"), office = part(w, "office");
  if (p.lasting && lasting != null && lasting < 40) hard.push("wearers say it fades fast");
  if (p.wear === "office" && office != null && office < 40) warn.push("wearers find it too loud for work");
  if (p.season && part(w, p.season) == null && (part(w, OTHER[p.season]) ?? 0) >= 70)
    warn.push(`wearers mostly save it for ${p.season === "summer" ? "cold" : "warm"} weather`);
  return [hard, warn];
}
export type FragranceMatch = { pct: number | null; hard: boolean; warn: boolean; reasons: string[]; strong: FragrancePart[] };
export function fragranceMatch(w: FragranceWire, p: FragrancePicks): FragranceMatch {
  const [hard, warn] = catches(w, p);
  if (w.loved == null) return { pct: null, hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong: [] };
  let sum = w.loved * W_LOVED, wt = W_LOVED;
  const u = p.wear ? wearScore(w, p.wear) : null, x = p.season ? part(w, p.season) : null, l = p.lasting ? part(w, "lasting") : null;
  if (u != null) { sum += u * W_WEAR; wt += W_WEAR; }
  if (x != null) { sum += x * W_SEASON; wt += W_SEASON; }
  if (l != null) { sum += l * W_SEASON; wt += W_SEASON; }
  let pct = Math.round(sum / wt);
  if (hard.length) pct = Math.min(pct, HARD_CAP); else if (warn.length) pct = Math.min(pct, WARN_CAP);
  // What people like most among the picked parts (65+).
  const keys = [...(p.wear ? PARTS[p.wear].map(([k]) => k) : []), ...(p.season ? [p.season] : []), ...(p.lasting ? ["lasting" as const] : [])];
  const strong = [...new Set(keys)].filter(k => (part(w, k) ?? 0) >= 65).sort((a, b) => part(w, b)! - part(w, a)!).slice(0, 2);
  return { pct: Math.max(0, Math.min(99, pct)), hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong };
}
/** Ranked for the picks: hard mismatches last, then softer ones, then by match % and by how much backs it. */
export function rankFragrance(wire: FragranceWire[], p: FragrancePicks, keep: (w: FragranceWire) => boolean = () => true) {
  return wire.filter(keep).map(w => ({ w, m: fragranceMatch(w, p) })).sort((a, b) =>
    Number(a.m.hard) - Number(b.m.hard) || Number(a.m.warn) - Number(b.m.warn) || (b.m.pct ?? -1) - (a.m.pct ?? -1) || b.w.n - a.w.n);
}
/** The fit bands (as lib/sleep-match.ts): Strong fit 75+, Worth a look 55-74. */
export const fragranceFit = (pct: number | null) => pct === null ? "thin" as const : pct >= 75 ? "good" as const : pct >= 55 ? "maybe" as const : "no" as const;
/** The words for a strong part in a reason line ("Wearers and reviewers like its longevity and value."). */
export const PART_WORDS: Record<FragrancePart, string> = { daily: "versatility", office: "office-friendly scent", date: "date-night appeal",
  summer: "freshness in warm weather", winter: "warmth in cold weather", lasting: "longevity", value: "value" };
