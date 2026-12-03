// KeyboardRecs' quick match (its home, catalogue and "Is it right for me?", 2026-12-03, the redesign port): what you use it
// for, the size you want and wireless, matched on what owners and reviewers say about each product (its tags,
// lib/keyboard-wire.ts), its category and the catalogue's own layout and connection (lib/spec-filters/keyboard.ts). Pure and
// small, so the lists re-rank in the browser on every tap (instant filters) and tests feed plain objects. Shaped like
// CoffeeRecs' (lib/coffee-match.ts); the weights wait for the owner's yardstick check. Switch feel is left out: most boards
// ship with a choice of switches, so the catalogue can't say one product is linear or tactile.

export type KeyboardUse = "gaming" | "work" | "custom";
/** Layout groups as lib/spec-filters/keyboard.ts names them; the pick merges the small ones. */
export type KeyboardSize = "full" | "tkl" | "75" | "compact";
export type KeyboardPicks = { use: KeyboardUse | null; size: KeyboardSize | null; wireless: boolean };
export const NO_KEYBOARD_PICKS: KeyboardPicks = { use: null, size: null, wireless: false };
export const keyboardPickedAny = (p: KeyboardPicks) => !!(p.use || p.size || p.wireless);
/** The parts a product is judged on, from the review tags (lib/niche/keyboard.ts tags). */
export type KeyboardPart = "feel" | "sound" | "build" | "software" | "rapid" | "comfort" | "mod" | "wireless" | "value";
/** What the catalogue says, null where unknown: a pick never drops a product on an unknown. `layout`: the spec filter's
 *  group key (full, 96, tkl, 75, 65, 60, split); `wireless`: true, false (wired only) or null. */
export type KeyboardWire = { id: string; category: string | null; layout: string | null; wireless: boolean | null; loved: number | null; n: number;
  s: Partial<Record<KeyboardPart, [number, number]>> };

export const USES: [KeyboardUse, string][] = [["gaming", "Gaming"], ["work", "Typing & work"], ["custom", "Custom builds"]];
export const SIZES: [KeyboardSize, string][] = [["full", "Full size"], ["tkl", "TKL"], ["75", "75%"], ["compact", "65% or smaller"]];
const PARTS: Record<KeyboardUse, [KeyboardPart, number][]> = {
  gaming: [["rapid", 3], ["feel", 2], ["build", 1], ["software", 1]],
  work: [["comfort", 3], ["feel", 2], ["sound", 1], ["build", 1]],
  custom: [["mod", 3], ["sound", 2], ["feel", 2], ["build", 1]],
};
/** Which layout groups each size pick takes: 96-98% boards keep the number pad, so they count as full size. */
const SIZE_GROUPS: Record<KeyboardSize, string[]> = { full: ["full", "96"], tkl: ["tkl"], "75": ["75"], compact: ["65", "60"] };
const SIZE_WORDS: Record<string, string> = { full: "a full-size board", "96": "a 96% board", tkl: "a TKL board", "75": "a 75% board", "65": "a 65% board", "60": "a 60% board", split: "a split board" };
const W_LOVED = 0.4, W_USE = 0.4, W_WIRE = 0.2, HARD_CAP = 54, WARN_CAP = 74, MIN_VOICES = 2;
/** With nothing said about the parts a use needs: a neutral start. The category then moves it (built for the use or not). */
const NO_PARTS = 60, FIT_BONUS = 12, MISFIT = 15;
/** Parts, not boards: switches and keycaps go into a keyboard, so size and wireless don't apply to them. */
const isPart = (c: string | null) => c === "Switches" || c === "Keycaps";

const part = (w: KeyboardWire, k: KeyboardPart) => { const s = w.s[k]; return s && s[1] >= MIN_VOICES ? s[0] : null; };
/** Whether the category suits the use: true, false, or null (no lean either way). */
function builtFor(w: KeyboardWire, u: KeyboardUse): boolean | null {
  const c = w.category ?? "";
  if (u === "gaming") return c === "Rapid trigger keyboard" ? true : c === "Ergonomic keyboard" ? false : null;
  if (u === "work") return c === "Ergonomic keyboard" || c === "Low-profile keyboard" ? true : null;
  return c === "Keyboard kit" || isPart(c) ? true : null;
}
function useScore(w: KeyboardWire, u: KeyboardUse): number | null {
  let sum = 0, wt = 0;
  for (const [k, x] of PARTS[u]) { const s = part(w, k); if (s != null) { sum += s * x; wt += x; } }
  const fits = builtFor(w, u);
  // What people say about the parts this use needs, then the category's lean on top (a rapid trigger board for gaming).
  return Math.max(0, Math.min(100, (wt ? sum / wt : NO_PARTS) + (fits ? FIT_BONUS : fits === false ? -MISFIT : 0)));
}

/** Why a product can't be a strong fit for these picks: [hard reasons, softer warnings]. */
export function catches(w: KeyboardWire, p: KeyboardPicks): [string[], string[]] {
  const hard: string[] = [], warn: string[] = [];
  const board = !isPart(w.category);
  // Switches and keycaps go into a keyboard: a size or wireless pick asks for a whole board.
  if ((p.size || p.wireless) && !board) hard.push(`it is ${w.category === "Keycaps" ? "a keycap set" : "a switch"}, not a whole keyboard`);
  if (p.size && board && w.layout && !SIZE_GROUPS[p.size].includes(w.layout)) hard.push(`it is ${SIZE_WORDS[w.layout] ?? "another size"}`);
  if (p.wireless && board && w.wireless === false) hard.push("it is wired only");
  else if (p.wireless && board && (part(w, "wireless") ?? 100) < 40) warn.push("owners report connection or battery trouble");
  if (p.use === "gaming" && w.category === "Ergonomic keyboard") warn.push("ergonomic boards are built for typing more than games");
  return [hard, warn];
}
export type KeyboardMatch = { pct: number | null; hard: boolean; warn: boolean; reasons: string[]; strong: KeyboardPart[] };
export function keyboardMatch(w: KeyboardWire, p: KeyboardPicks): KeyboardMatch {
  const [hard, warn] = catches(w, p);
  if (w.loved == null) return { pct: null, hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong: [] };
  let sum = w.loved * W_LOVED, wt = W_LOVED;
  const u = p.use ? useScore(w, p.use) : null, x = p.wireless ? part(w, "wireless") : null;
  if (u != null) { sum += u * W_USE; wt += W_USE; }
  if (x != null) { sum += x * W_WIRE; wt += W_WIRE; }
  let pct = Math.round(sum / wt);
  if (hard.length) pct = Math.min(pct, HARD_CAP); else if (warn.length) pct = Math.min(pct, WARN_CAP);
  const keys = [...(p.use ? PARTS[p.use].map(([k]) => k) : []), ...(p.wireless ? ["wireless" as const] : [])];
  const strong = [...new Set(keys)].filter(k => (part(w, k) ?? 0) >= 65).sort((a, b) => part(w, b)! - part(w, a)!).slice(0, 2);
  return { pct: Math.max(0, Math.min(99, pct)), hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong };
}
/** Ranked for the picks: hard mismatches last, then softer ones, then by match % and by how much backs it. */
export function rankKeyboards(wire: KeyboardWire[], p: KeyboardPicks, keep: (w: KeyboardWire) => boolean = () => true) {
  return wire.filter(keep).map(w => ({ w, m: keyboardMatch(w, p) })).sort((a, b) =>
    Number(a.m.hard) - Number(b.m.hard) || Number(a.m.warn) - Number(b.m.warn) || (b.m.pct ?? -1) - (a.m.pct ?? -1) || b.w.n - a.w.n);
}
/** The fit bands (as lib/coffee-match.ts): Strong fit 75+, Worth a look 55-74. */
export const keyboardFit = (pct: number | null) => pct === null ? "thin" as const : pct >= 75 ? "good" as const : pct >= 55 ? "maybe" as const : "no" as const;
/** The words for a strong part in a reason line. */
export const PART_WORDS: Record<KeyboardPart, string> = { feel: "typing feel", sound: "sound", build: "build", software: "software", rapid: "rapid trigger",
  comfort: "comfort", mod: "how easy it is to mod", wireless: "wireless connection", value: "value" };
