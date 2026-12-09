// ClimbingRecs' quick match (its home, catalogue and "Is it right for me?", 2026-12-09, the redesign port): what you climb,
// your level and whether comfort comes first, matched on what climbers and reviewers say about each product (its tags,
// lib/climbing-wire.ts) and its category (a crash pad is bouldering gear; ropes, harnesses and belay devices are not).
// Pure and small, so the lists re-rank in the browser on every tap (instant filters) and tests feed plain objects. Shaped
// like CameraRecs' (lib/camera-match.ts); the weights wait for the owner's yardstick check.

export type ClimbingUse = "boulder" | "sport" | "trad";
export type ClimbingLevel = "new" | "mid" | "adv";
export type ClimbingPicks = { use: ClimbingUse | null; level: ClimbingLevel | null; comfort: boolean };
export const NO_CLIMBING_PICKS: ClimbingPicks = { use: null, level: null, comfort: false };
export const climbingPickedAny = (p: ClimbingPicks) => !!(p.use || p.level || p.comfort);
/** The parts a product is judged on, from the review tags (lib/niche/climbing.ts tags). */
export type ClimbingPart = "comfort" | "edging" | "hooks" | "sensitive" | "rubber" | "durable" | "belay" | "light" | "value";
/** What the catalogue says: `category` (Climbing shoe, Harness ...) and `type` (the list's Type filter key, lib/climbing-wire.ts). */
export type ClimbingWire = { id: string; category: string | null; type: string | null; loved: number | null; n: number;
  s: Partial<Record<ClimbingPart, [number, number]>> };

export const USES: [ClimbingUse, string][] = [["boulder", "Bouldering"], ["sport", "Sport & gym routes"], ["trad", "Trad & multi-pitch"]];
export const LEVELS: [ClimbingLevel, string][] = [["new", "New"], ["mid", "Intermediate"], ["adv", "Advanced"]];
const PARTS: Record<ClimbingUse, [ClimbingPart, number][]> = {
  boulder: [["hooks", 3], ["sensitive", 2], ["rubber", 1], ["durable", 1]],
  sport: [["edging", 3], ["belay", 2], ["rubber", 1], ["comfort", 1], ["light", 1]],
  trad: [["comfort", 3], ["edging", 2], ["durable", 1], ["light", 1]],
};
const LEVEL_PARTS: Record<ClimbingLevel, [ClimbingPart, number][]> = {
  new: [["comfort", 3], ["durable", 2], ["value", 1]],
  mid: [["comfort", 1], ["edging", 1], ["rubber", 1], ["durable", 1], ["value", 1]],
  adv: [["sensitive", 2], ["hooks", 2], ["edging", 2], ["rubber", 1]],
};
const W_LOVED = 0.5, W_USE = 0.3, W_LEVEL = 0.2, HARD_CAP = 54, WARN_CAP = 74, MIN_VOICES = 2;
/** With nothing said about the parts a use needs: a neutral start. The category then moves it (built for the use or not). */
const NO_PARTS = 60, FIT_BONUS = 10, MISFIT = 12;
const ROPE_GEAR = new Set(["Rope", "Harness", "Belay device"]);

const part = (w: ClimbingWire, k: ClimbingPart) => { const s = w.s[k]; return s && s[1] >= MIN_VOICES ? s[0] : null; };
/** Whether the category suits the use: true, false, or null (no lean either way). */
function builtFor(w: ClimbingWire, u: ClimbingUse): boolean | null {
  const c = w.category ?? "";
  if (c === "Crash pad") return u === "boulder";
  if (ROPE_GEAR.has(c)) return u === "boulder" ? false : null;
  return null;
}
function partsScore(w: ClimbingWire, parts: [ClimbingPart, number][]): number | null {
  let sum = 0, wt = 0;
  for (const [k, x] of parts) { const s = part(w, k); if (s != null) { sum += s * x; wt += x; } }
  return wt ? sum / wt : null;
}
function useScore(w: ClimbingWire, u: ClimbingUse): number {
  const fits = builtFor(w, u);
  return Math.max(0, Math.min(100, (partsScore(w, PARTS[u]) ?? NO_PARTS) + (fits ? FIT_BONUS : fits === false ? -MISFIT : 0)));
}

/** Why a product can't be a strong fit for these picks: [hard reasons, softer warnings]. */
export function catches(w: ClimbingWire, p: ClimbingPicks): [string[], string[]] {
  const hard: string[] = [], warn: string[] = [];
  if (p.use && p.use !== "boulder" && w.category === "Crash pad") hard.push("a crash pad is bouldering gear");
  if (p.use === "boulder" && w.category && ROPE_GEAR.has(w.category)) hard.push("bouldering needs no rope, harness or belay device");
  const comfort = part(w, "comfort");
  if ((p.comfort || p.level === "new") && comfort != null && comfort < 45) warn.push("climbers often find it painful");
  if (p.level === "new" && (part(w, "durable") ?? 100) < 40) warn.push("climbers report it wears out fast");
  return [hard, warn];
}
export type ClimbingMatch = { pct: number | null; hard: boolean; warn: boolean; reasons: string[]; strong: ClimbingPart[] };
export function climbingMatch(w: ClimbingWire, p: ClimbingPicks): ClimbingMatch {
  const [hard, warn] = catches(w, p);
  if (w.loved == null) return { pct: null, hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong: [] };
  let sum = w.loved * W_LOVED, wt = W_LOVED;
  if (p.use) { sum += useScore(w, p.use) * W_USE; wt += W_USE; }
  const lv = p.level ? partsScore(w, LEVEL_PARTS[p.level]) : null;
  if (lv != null) { sum += lv * W_LEVEL; wt += W_LEVEL; }
  if (p.comfort) { const c = part(w, "comfort"); if (c != null) { sum += c * W_LEVEL; wt += W_LEVEL; } }
  let pct = Math.round(sum / wt);
  if (hard.length) pct = Math.min(pct, HARD_CAP); else if (warn.length) pct = Math.min(pct, WARN_CAP);
  const keys = [...(p.use ? PARTS[p.use].map(([k]) => k) : []), ...(p.level ? LEVEL_PARTS[p.level].map(([k]) => k) : []), ...(p.comfort ? ["comfort" as const] : [])];
  const strong = [...new Set(keys)].filter(k => (part(w, k) ?? 0) >= 65).sort((a, b) => part(w, b)! - part(w, a)!).slice(0, 2);
  return { pct: Math.max(0, Math.min(99, pct)), hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong };
}
/** Ranked for the picks: hard mismatches last, then softer ones, then by match % and by how much backs it. */
export function rankClimbing(wire: ClimbingWire[], p: ClimbingPicks, keep: (w: ClimbingWire) => boolean = () => true) {
  return wire.filter(keep).map(w => ({ w, m: climbingMatch(w, p) })).sort((a, b) =>
    Number(a.m.hard) - Number(b.m.hard) || Number(a.m.warn) - Number(b.m.warn) || (b.m.pct ?? -1) - (a.m.pct ?? -1) || b.w.n - a.w.n);
}
/** The fit bands (as lib/camera-match.ts): Strong fit 75+, Worth a look 55-74. */
export const climbingFit = (pct: number | null) => pct === null ? "thin" as const : pct >= 75 ? "good" as const : pct >= 55 ? "maybe" as const : "no" as const;
/** The words for a strong part in a reason line. */
export const PART_WORDS: Record<ClimbingPart, string> = { comfort: "comfort", edging: "edging", hooks: "heel and toe hooks", sensitive: "sensitivity",
  rubber: "rubber", durable: "durability", belay: "smooth belaying", light: "low weight", value: "value" };
