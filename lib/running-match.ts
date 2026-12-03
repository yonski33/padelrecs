// RunningRecs' quick match on the v3 pages (its community home, catalogue and type pages): the run type, the surface, the
// feel underfoot and Stable, matched on what runners and reviewers say about each shoe (its review tags, lib/running-wire.ts)
// and its category (lib/niche/running.ts specs). Pure and small, so the lists re-rank in the browser on every tap (instant
// filters) and tests feed plain objects. Shaped like CoffeeRecs' (lib/coffee-match.ts, 2026-11-28); the weights wait for the
// owner's yardstick check.
//   - how loved it is is the base (0.4); the run type (0.3), the feel (0.3) and Stable (0.3) count only when picked and backed;
//   - a part counts only with 2+ voices behind it (a review tag each);
//   - a hard mismatch (a trail shoe picked for the road or the other way round, a race shoe for easy miles, a shoe runners
//     call unstable with Stable ticked) holds the % under "Worth a look" and sorts the row after the rest; a softer one (a
//     max cushion shoe for race day, Stable ticked on a shoe nobody calls stable) under "Strong fit".

export type RunType = "easy" | "long" | "speed" | "race";
export type RunSurface = "road" | "trail";
export type RunFeel = "soft" | "firm";
export type RunningPicks = { run: RunType | null; surface: RunSurface | null; feel: RunFeel | null; stable: boolean };
export const NO_RUNNING_PICKS: RunningPicks = { run: null, surface: null, feel: null, stable: false };
export const runningPickedAny = (p: RunningPicks) => !!(p.run || p.surface || p.feel || p.stable);
/** The parts a shoe is judged on, from its review tags (lib/running-wire.ts PART_TAGS). `soft` is the feel underfoot: 100 =
 *  soft, 0 = firm (neither is good or bad on its own). */
export type RunningPart = "cushion" | "bounce" | "stability" | "fit" | "long" | "durability" | "soft";
/** One shoe's match inputs, as the page sends them to the browser: part → [score 0-100, voices]; `loved` 0-100 or null. */
export type RunningWire = { id: string; category: string | null; loved: number | null; n: number; s: Partial<Record<RunningPart, [number, number]>> };

export const RUNS: [RunType, string][] = [["easy", "Easy miles"], ["long", "Long runs"], ["speed", "Workouts"], ["race", "Race day"]];
export const SURFACES: [RunSurface, string][] = [["road", "Road"], ["trail", "Trail"]];
export const FEELS: [RunFeel, string][] = [["soft", "Soft"], ["firm", "Firm"]];
const PARTS: Record<RunType, [RunningPart, number][]> = {
  easy: [["cushion", 2], ["fit", 2], ["durability", 2]],
  long: [["long", 3], ["cushion", 2.5], ["fit", 1.5]],
  speed: [["bounce", 3], ["fit", 1]],
  race: [["bounce", 3], ["fit", 1]],
};
/** The categories made for each run type (lib/niche/running.ts typePages). */
const BUILT: Record<RunType, string[]> = {
  easy: ["Daily trainer", "Max cushion", "Stability"],
  long: ["Max cushion", "Daily trainer", "Stability"],
  speed: ["Tempo", "Racing"],
  race: ["Racing", "Tempo"],
};
const W_LOVED = 0.4, W_PART = 0.3, HARD_CAP = 54, WARN_CAP = 74, MIN_VOICES = 2;
/** With nothing said about the parts a run type needs: the category alone (made for it or not). */
const NO_PARTS_FIT = 65, NO_PARTS_MISFIT = 40;

const part = (w: RunningWire, k: RunningPart) => { const s = w.s[k]; return s && s[1] >= MIN_VOICES ? s[0] : null; };
const built = (w: RunningWire, r: RunType) => w.category ? BUILT[r].includes(w.category) : null;
function runScore(w: RunningWire, r: RunType): number | null {
  let sum = 0, wt = 0;
  for (const [k, x] of PARTS[r]) { const s = part(w, k); if (s != null) { sum += s * x; wt += x; } }
  const fits = built(w, r);
  if (!wt) return fits === false ? NO_PARTS_MISFIT : fits ? NO_PARTS_FIT : null;
  return sum / wt;
}

/** Why a shoe can't be a strong fit for these picks: [hard reasons, softer warnings]. */
export function catches(w: RunningWire, p: RunningPicks): [string[], string[]] {
  const hard: string[] = [], warn: string[] = [];
  const c = w.category ?? "", st = part(w, "stability"), soft = part(w, "soft");
  if (p.surface === "trail" && c && c !== "Trail") hard.push("it's a road shoe");
  if (p.surface === "road" && c === "Trail") warn.push("it's made for trails");
  if (p.run === "race" && (c === "Max cushion" || c === "Stability")) warn.push("it's built for comfort more than race day");
  if ((p.run === "easy" || p.run === "long") && c === "Racing") hard.push("it's a race-day shoe");
  if (p.stable && st != null && st < 40) hard.push("runners call it unstable");
  else if (p.stable && st == null && c !== "Stability") warn.push("few runners say how stable it is");
  if (p.feel === "soft" && soft != null && soft < 35) warn.push("runners call it firm");
  if (p.feel === "firm" && soft != null && soft > 65) warn.push("runners call it soft");
  return [hard, warn];
}
export type RunningMatch = { pct: number | null; hard: boolean; warn: boolean; reasons: string[]; strong: RunningPart[] };
export function runningMatch(w: RunningWire, p: RunningPicks): RunningMatch {
  const [hard, warn] = catches(w, p);
  if (w.loved == null) return { pct: null, hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong: [] };
  let sum = w.loved * W_LOVED, wt = W_LOVED;
  const add = (v: number | null) => { if (v != null) { sum += v * W_PART; wt += W_PART; } };
  add(p.run ? runScore(w, p.run) : null);
  const soft = part(w, "soft");
  add(p.feel && soft != null ? (p.feel === "soft" ? soft : 100 - soft) : null);
  add(p.stable ? part(w, "stability") : null);
  let pct = Math.round(sum / wt);
  if (hard.length) pct = Math.min(pct, HARD_CAP); else if (warn.length) pct = Math.min(pct, WARN_CAP);
  // What runners like most among the picked parts (65+).
  const keys = [...(p.run ? PARTS[p.run].map(([k]) => k) : []), ...(p.stable ? ["stability" as const] : [])];
  const strong = [...new Set(keys)].filter(k => (part(w, k) ?? 0) >= 65).sort((a, b) => part(w, b)! - part(w, a)!).slice(0, 2);
  return { pct: Math.max(0, Math.min(99, pct)), hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong };
}
/** Ranked for the picks: hard mismatches last, then softer ones, then by match % and by how much backs it. */
export function rankRunning(wire: RunningWire[], p: RunningPicks, keep: (w: RunningWire) => boolean = () => true) {
  return wire.filter(keep).map(w => ({ w, m: runningMatch(w, p) })).sort((a, b) =>
    Number(a.m.hard) - Number(b.m.hard) || Number(a.m.warn) - Number(b.m.warn) || (b.m.pct ?? -1) - (a.m.pct ?? -1) || b.w.n - a.w.n);
}
/** The fit bands (as lib/coffee-match.ts): Strong fit 75+, Worth a look 55-74. */
export const runningFit = (pct: number | null) => pct === null ? "thin" as const : pct >= 75 ? "good" as const : pct >= 55 ? "maybe" as const : "no" as const;
/** The words for a strong part in a reason line. */
export const PART_WORDS: Record<RunningPart, string> = { cushion: "cushioning", bounce: "bounce", stability: "stability", fit: "fit",
  long: "comfort on long runs", durability: "durability", soft: "soft ride" };
