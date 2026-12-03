// MonitorRecs' quick match (its home, catalogue and "Is it right for me?", 2026-12-03, the redesign port): what you use it
// for, the size you want and high refresh, matched on what owners and reviewers say about each monitor (its tags,
// lib/monitor-wire.ts), its category and the catalogue's own screen column (lib/spec-filters/monitor.ts). Pure and small, so
// the lists re-rank in the browser on every tap (instant filters) and tests feed plain objects. Shaped like KeyboardRecs'
// (lib/keyboard-match.ts); the weights wait for the owner's yardstick check.

export type MonitorUse = "gaming" | "work" | "creative";
/** Size picks over lib/spec-filters/monitor.ts size groups (24, 27, 32, 34, 38, 42). */
export type MonitorSize = "24" | "27" | "32" | "big";
export type MonitorPicks = { use: MonitorUse | null; size: MonitorSize | null; fast: boolean };
export const NO_MONITOR_PICKS: MonitorPicks = { use: null, size: null, fast: false };
export const monitorPickedAny = (p: MonitorPicks) => !!(p.use || p.size || p.fast);
/** The parts a monitor is judged on, from the review tags (lib/niche/monitor.ts tags). */
export type MonitorPart = "picture" | "text" | "hdr" | "motion" | "build" | "reliable" | "software" | "value";
/** What the catalogue says, null where unknown: a pick never drops a monitor on an unknown. `size`: the spec filter's size
 *  group key; `fast`: true (reaches 144 Hz or more), false (tops out under 144 Hz) or null. */
export type MonitorWire = { id: string; category: string | null; size: string | null; fast: boolean | null; loved: number | null; n: number;
  s: Partial<Record<MonitorPart, [number, number]>> };

export const USES: [MonitorUse, string][] = [["gaming", "Gaming"], ["work", "Work & coding"], ["creative", "Photo & video"]];
export const SIZES: [MonitorSize, string][] = [["24", "24\" or smaller"], ["27", "27\""], ["32", "32\""], ["big", "34\" and up"]];
const PARTS: Record<MonitorUse, [MonitorPart, number][]> = {
  gaming: [["motion", 3], ["picture", 2], ["hdr", 1], ["reliable", 1]],
  work: [["text", 3], ["build", 2], ["reliable", 1], ["picture", 1]],
  creative: [["picture", 3], ["text", 2], ["hdr", 1], ["reliable", 1]],
};
const SIZE_GROUPS: Record<MonitorSize, string[]> = { "24": ["24"], "27": ["27"], "32": ["32"], big: ["34", "38", "42"] };
const SIZE_WORDS: Record<string, string> = { "24": "a 24\" class screen", "27": "a 27\" screen", "32": "a 32\" screen", "34": "a 34\" ultrawide", "38": "a 38-40\" screen", "42": "a 42\" or larger screen" };
const W_LOVED = 0.45, W_USE = 0.4, W_FAST = 0.15, HARD_CAP = 54, WARN_CAP = 74, MIN_VOICES = 2;
/** With nothing said about the parts a use needs: a neutral start. The category then moves it (built for the use or not). */
const NO_PARTS = 60, FIT_BONUS = 10, MISFIT = 12;

const part = (w: MonitorWire, k: MonitorPart) => { const s = w.s[k]; return s && s[1] >= MIN_VOICES ? s[0] : null; };
/** Whether the category suits the use: true, false, or null (no lean either way). */
function builtFor(w: MonitorWire, u: MonitorUse): boolean | null {
  const c = w.category ?? "";
  if (u === "gaming") return c === "Gaming" ? true : c === "Portable" ? false : null;
  if (u === "work") return c === "Productivity" || c === "Mac & creator" ? true : null;
  return c === "Mac & creator" ? true : c === "Portable" ? false : null;
}
function useScore(w: MonitorWire, u: MonitorUse): number {
  let sum = 0, wt = 0;
  for (const [k, x] of PARTS[u]) { const s = part(w, k); if (s != null) { sum += s * x; wt += x; } }
  const fits = builtFor(w, u);
  return Math.max(0, Math.min(100, (wt ? sum / wt : NO_PARTS) + (fits ? FIT_BONUS : fits === false ? -MISFIT : 0)));
}

/** Why a monitor can't be a strong fit for these picks: [hard reasons, softer warnings]. */
export function catches(w: MonitorWire, p: MonitorPicks): [string[], string[]] {
  const hard: string[] = [], warn: string[] = [];
  if (p.size && w.size && !SIZE_GROUPS[p.size].includes(w.size)) hard.push(`it is ${SIZE_WORDS[w.size] ?? "another size"}`);
  if (p.fast && w.fast === false) hard.push("it tops out under 144 Hz");
  if (p.use === "gaming" && w.fast === false && !p.fast) warn.push("it tops out under 144 Hz, slow for fast games");
  if ((p.use === "work" || p.use === "creative") && (part(w, "text") ?? 100) < 40) warn.push("owners report fuzzy or fringed text");
  return [hard, warn];
}
export type MonitorMatch = { pct: number | null; hard: boolean; warn: boolean; reasons: string[]; strong: MonitorPart[] };
export function monitorMatch(w: MonitorWire, p: MonitorPicks): MonitorMatch {
  const [hard, warn] = catches(w, p);
  if (w.loved == null) return { pct: null, hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong: [] };
  let sum = w.loved * W_LOVED, wt = W_LOVED;
  const u = p.use ? useScore(w, p.use) : null, x = p.fast ? part(w, "motion") : null;
  if (u != null) { sum += u * W_USE; wt += W_USE; }
  if (x != null) { sum += x * W_FAST; wt += W_FAST; }
  let pct = Math.round(sum / wt);
  if (hard.length) pct = Math.min(pct, HARD_CAP); else if (warn.length) pct = Math.min(pct, WARN_CAP);
  const keys = [...(p.use ? PARTS[p.use].map(([k]) => k) : []), ...(p.fast ? ["motion" as const] : [])];
  const strong = [...new Set(keys)].filter(k => (part(w, k) ?? 0) >= 65).sort((a, b) => part(w, b)! - part(w, a)!).slice(0, 2);
  return { pct: Math.max(0, Math.min(99, pct)), hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong };
}
/** Ranked for the picks: hard mismatches last, then softer ones, then by match % and by how much backs it. */
export function rankMonitors(wire: MonitorWire[], p: MonitorPicks, keep: (w: MonitorWire) => boolean = () => true) {
  return wire.filter(keep).map(w => ({ w, m: monitorMatch(w, p) })).sort((a, b) =>
    Number(a.m.hard) - Number(b.m.hard) || Number(a.m.warn) - Number(b.m.warn) || (b.m.pct ?? -1) - (a.m.pct ?? -1) || b.w.n - a.w.n);
}
/** The fit bands (as lib/keyboard-match.ts): Strong fit 75+, Worth a look 55-74. */
export const monitorFit = (pct: number | null) => pct === null ? "thin" as const : pct >= 75 ? "good" as const : pct >= 55 ? "maybe" as const : "no" as const;
/** The words for a strong part in a reason line. */
export const PART_WORDS: Record<MonitorPart, string> = { picture: "picture", text: "text clarity", hdr: "HDR", motion: "motion clarity", build: "build and stand",
  reliable: "reliability", software: "menus and software", value: "value" };
