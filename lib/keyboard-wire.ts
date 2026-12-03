// KeyboardRecs' quick match inputs (lib/keyboard-match.ts), built on the server from each product's review tags and the
// catalogue's layout and connection (lib/spec-filters/keyboard.ts), as lib/coffee-wire.ts does for CoffeeRecs.
import type { KeyboardPart, KeyboardWire } from "./keyboard-match";
import { layout, connection } from "./spec-filters/keyboard";

/** The tags that speak for or against each part (lib/niche/keyboard.ts tags). */
export const PART_TAGS: Record<KeyboardPart, { pos: string[]; neg: string[] }> = {
  feel: { pos: ["smooth switches", "great stabilizers", "great performance"], neg: ["rattly stabilizers"] },
  sound: { pos: ["great sound"], neg: ["rattly stabilizers"] },
  build: { pos: ["solid build"], neg: ["quality control issues", "durability issues", "keycap shine"] },
  software: { pos: ["good software"], neg: ["bad software"] },
  rapid: { pos: ["good rapid trigger"], neg: ["chatter"] },
  comfort: { pos: ["comfortable"], neg: ["uncomfortable"] },
  mod: { pos: ["easy to mod", "hot-swappable"], neg: [] },
  wireless: { pos: [], neg: ["connection issues", "short battery life"] },
  value: { pos: ["great value"], neg: ["overpriced"] },
};
const PARTS = Object.keys(PART_TAGS) as KeyboardPart[];
/** Smoothing: every part starts as if one voice said "fine" (50), so one tag never decides it. */
const PRIOR = 1;
/** How loved starts as if 3 people were mixed, so 3 happy owners don't outrank 40 mostly happy ones. */
const LOVED_PRIOR = 3;

/** The catalogue's layout group (full, 96, tkl, 75, 65, 60, split) and whether it is wireless; unknown stays null. */
export function specOf(p: { balance?: string | null; core?: string | null }) {
  const l = layout.classify(p as Record<string, unknown>)[0] ?? null, c = connection.classify(p as Record<string, unknown>);
  return { layout: l, wireless: c.length ? !c.includes("wired") : null };
}

export type WireInput = {
  id: string; category: string | null; balance: string | null; core: string | null;
  /** Owner reviews and web summaries: their tags and overall sentiment. */ opinions: { tags: string[]; sentiment: "positive" | "mixed" | "negative" | null }[];
};
export function keyboardWire(x: WireInput): KeyboardWire {
  const acc = Object.fromEntries(PARTS.map(k => [k, { sum: 0, n: 0 }])) as Record<KeyboardPart, { sum: number; n: number }>;
  for (const o of x.opinions) for (const k of PARTS) {
    const t = PART_TAGS[k], pos = o.tags.some(g => t.pos.includes(g)), neg = o.tags.some(g => t.neg.includes(g));
    if (pos !== neg) { acc[k].sum += pos ? 100 : 0; acc[k].n += 1; }
  }
  const s: KeyboardWire["s"] = {};
  for (const k of PARTS) if (acc[k].n) s[k] = [Math.round((acc[k].sum + 50 * PRIOR) / (acc[k].n + PRIOR)), acc[k].n];
  let pos = 0, mix = 0, n = 0;
  for (const o of x.opinions) if (o.sentiment) { n++; if (o.sentiment === "positive") pos++; else if (o.sentiment === "mixed") mix++; }
  const loved = n >= 2 ? Math.round(100 * (pos + mix / 2 + 0.5 * LOVED_PRIOR) / (n + LOVED_PRIOR)) : null;
  return { id: x.id, category: x.category, ...specOf(x), loved, n, s };
}
