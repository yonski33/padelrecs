// SleepRecs' quick match (its home, catalogue and "Is it right for me?", 2026-12-09, the redesign port): how you sleep, what
// matters most and whether you share the bed, matched on what owners and reviewers say about each product (review tags and,
// once creator cards land, the reviewers' words per part, lib/sleep-wire.ts). Pure and small, so the lists re-rank in the
// browser on every tap (instant filters) and tests feed plain objects. Shaped like CoffeeRecs' (lib/coffee-match.ts); the
// weights wait for the owner's yardstick check.
//   - how loved it is is the base (0.4); the sleep position (0.3) and what you want (0.3) count only when picked and backed;
//   - a part counts only with 2+ voices behind it (a tag or a reviewer's word each);
//   - a hard mismatch (Sleeping cool picked and owners say it sleeps hot) holds the % under "Worth a look" and sorts the row
//     after the rest; a softer one (owners say it is poor for the picked position, or it passes motion on a shared bed) under
//     "Strong fit".

export type SleepPosition = "side" | "back" | "stomach";
export type SleepWant = "relief" | "support" | "cool";
export type SleepPicks = { position: SleepPosition | null; want: SleepWant | null; shared: boolean };
export const NO_SLEEP_PICKS: SleepPicks = { position: null, want: null, shared: false };
export const sleepPickedAny = (p: SleepPicks) => !!(p.position || p.want || p.shared);
/** The parts a product is judged on (lib/niche/sleep.ts tags, lib/thread/creators.ts SLEEP_ATTRS). */
export type SleepPart = "side" | "back" | "stomach" | "relief" | "support" | "cool" | "motion" | "durable" | "value";
/** One product's match inputs, as the page sends them to the browser: part → [score 0-100, voices]; `loved` 0-100 or null. */
export type SleepWire = { id: string; category: string | null; loved: number | null; n: number; s: Partial<Record<SleepPart, [number, number]>> };

export const POSITIONS: [SleepPosition, string][] = [["side", "Side"], ["back", "Back"], ["stomach", "Stomach"]];
export const WANTS: [SleepWant, string][] = [["relief", "Pressure relief"], ["support", "Firm support"], ["cool", "Sleeping cool"]];
/** What a sleep position needs from a bed or pillow: its own part first, then the parts that matter most for it. */
const PARTS: Record<SleepPosition, [SleepPart, number][]> = {
  side: [["side", 3], ["relief", 2], ["durable", 1]],
  back: [["back", 3], ["support", 2], ["durable", 1]],
  stomach: [["stomach", 3], ["support", 2.5], ["durable", 1]],
};
const W_LOVED = 0.4, W_POS = 0.3, W_WANT = 0.3, HARD_CAP = 54, WARN_CAP = 74, MIN_VOICES = 2;
/** The categories a sleep position is about (a sheet set or a sound machine has no position to fit). */
const BED_KINDS = new Set(["Mattress", "Mattress topper", "Pillow"]);
/** With nothing said about the parts a pick needs: a neutral start, moved by the category (built for it or not). */
const NO_PARTS = 60, FIT_BONUS = 10;

const part = (w: SleepWire, k: SleepPart) => { const s = w.s[k]; return s && s[1] >= MIN_VOICES ? s[0] : null; };
function positionScore(w: SleepWire, p: SleepPosition): number | null {
  if (!BED_KINDS.has(w.category ?? "")) return null;
  let sum = 0, wt = 0;
  for (const [k, x] of PARTS[p]) { const s = part(w, k); if (s != null) { sum += s * x; wt += x; } }
  return wt ? sum / wt : null;
}
function wantScore(w: SleepWire, x: SleepWant): number | null {
  const s = part(w, x);
  // A bed cooling system is built for sleeping cool: with nothing said yet it starts above neutral.
  if (s == null) return x === "cool" && w.category === "Bed cooling" ? NO_PARTS + FIT_BONUS : null;
  return s;
}

/** Why a product can't be a strong fit for these picks: [hard reasons, softer warnings]. */
export function catches(w: SleepWire, p: SleepPicks): [string[], string[]] {
  const hard: string[] = [], warn: string[] = [];
  const cool = part(w, "cool"), motion = part(w, "motion");
  if (p.want === "cool" && cool != null && cool < 40) hard.push("owners say it sleeps hot");
  if (p.position && BED_KINDS.has(w.category ?? "")) {
    const s = part(w, p.position);
    if (s != null && s < 40) warn.push(`owners find it uncomfortable for ${p.position} sleeping`);
  }
  if (p.shared && motion != null && motion < 40) warn.push("owners notice a partner's movement on it");
  return [hard, warn];
}
export type SleepMatch = { pct: number | null; hard: boolean; warn: boolean; reasons: string[]; strong: SleepPart[] };
export function sleepMatch(w: SleepWire, p: SleepPicks): SleepMatch {
  const [hard, warn] = catches(w, p);
  if (w.loved == null) return { pct: null, hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong: [] };
  let sum = w.loved * W_LOVED, wt = W_LOVED;
  const u = p.position ? positionScore(w, p.position) : null, x = p.want ? wantScore(w, p.want) : null, m = p.shared ? part(w, "motion") : null;
  if (u != null) { sum += u * W_POS; wt += W_POS; }
  if (x != null) { sum += x * W_WANT; wt += W_WANT; }
  if (m != null) { sum += m * W_WANT; wt += W_WANT; }
  let pct = Math.round(sum / wt);
  if (hard.length) pct = Math.min(pct, HARD_CAP); else if (warn.length) pct = Math.min(pct, WARN_CAP);
  // What people like most among the picked parts (65+).
  const keys = [...(p.position ? PARTS[p.position].map(([k]) => k) : []), ...(p.want ? [p.want] : []), ...(p.shared ? ["motion" as const] : [])];
  const strong = [...new Set(keys)].filter(k => (part(w, k) ?? 0) >= 65).sort((a, b) => part(w, b)! - part(w, a)!).slice(0, 2);
  return { pct: Math.max(0, Math.min(99, pct)), hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong };
}
/** Ranked for the picks: hard mismatches last, then softer ones, then by match % and by how much backs it. */
export function rankSleep(wire: SleepWire[], p: SleepPicks, keep: (w: SleepWire) => boolean = () => true) {
  return wire.filter(keep).map(w => ({ w, m: sleepMatch(w, p) })).sort((a, b) =>
    Number(a.m.hard) - Number(b.m.hard) || Number(a.m.warn) - Number(b.m.warn) || (b.m.pct ?? -1) - (a.m.pct ?? -1) || b.w.n - a.w.n);
}
/** The fit bands (as lib/coffee-match.ts): Strong fit 75+, Worth a look 55-74. */
export const sleepFit = (pct: number | null) => pct === null ? "thin" as const : pct >= 75 ? "good" as const : pct >= 55 ? "maybe" as const : "no" as const;
/** The words for a strong part in a reason line. */
export const PART_WORDS: Record<SleepPart, string> = { side: "comfort for side sleepers", back: "comfort for back sleepers", stomach: "comfort for stomach sleepers",
  relief: "pressure relief", support: "support", cool: "sleeping cool", motion: "motion isolation", durable: "how it holds up", value: "value" };
