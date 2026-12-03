// RunningRecs' quick match inputs (lib/running-match.ts): each shoe's category and the tags on runner reviews and web
// summaries (lib/niche/running.ts tags). Pure: plain inputs in, so tests feed plain objects. Shaped like CoffeeRecs'
// (lib/coffee-wire.ts). Creator reviews can join later, the same way coffee's do, once runningrecs has them.
import type { RunningPart, RunningWire } from "./running-match";

/** The tags that speak for or against each part. `soft` reads soft = for, firm = against (a feel, not a fault). */
export const PART_TAGS: Record<RunningPart, { pos: string[]; neg: string[] }> = {
  cushion: { pos: ["great cushioning"], neg: [] },
  bounce: { pos: ["responsive", "fast"], neg: ["heavy"] },
  stability: { pos: ["stable"], neg: ["unstable"] },
  fit: { pos: ["comfortable fit"], neg: ["narrow fit", "heel slip", "blisters"] },
  long: { pos: ["great for long runs"], neg: [] },
  durability: { pos: ["durable"], neg: ["wears out fast"] },
  soft: { pos: ["soft"], neg: ["firm"] },
};
const PARTS = Object.keys(PART_TAGS) as RunningPart[];
/** Smoothing: every part starts as if one voice said "fine" (50), so one tag never decides it. */
const PRIOR = 1;
/** How loved starts as if 3 people were mixed, so 3 happy runners don't outrank 40 mostly happy ones. */
const LOVED_PRIOR = 3;

export type WireInput = {
  id: string; category: string | null;
  /** Runner reviews and web summaries: their tags and overall sentiment. */ opinions: { tags: string[]; sentiment: "positive" | "mixed" | "negative" | null }[];
};
export function runningWire(x: WireInput): RunningWire {
  const acc = Object.fromEntries(PARTS.map(k => [k, { sum: 0, n: 0 }])) as Record<RunningPart, { sum: number; n: number }>;
  for (const o of x.opinions) for (const k of PARTS) {
    const t = PART_TAGS[k], pos = o.tags.some(g => t.pos.includes(g)), neg = o.tags.some(g => t.neg.includes(g));
    if (pos !== neg) { acc[k].sum += pos ? 100 : 0; acc[k].n += 1; }
  }
  const s: RunningWire["s"] = {};
  for (const k of PARTS) if (acc[k].n) s[k] = [Math.round((acc[k].sum + 50 * PRIOR) / (acc[k].n + PRIOR)), acc[k].n];
  // How loved: loved counts fully, mixed half, smoothed (LOVED_PRIOR); none under 2 voices.
  let pos = 0, mix = 0, n = 0;
  for (const o of x.opinions) if (o.sentiment) { n++; if (o.sentiment === "positive") pos++; else if (o.sentiment === "mixed") mix++; }
  const loved = n >= 2 ? Math.round(100 * (pos + mix / 2 + 0.5 * LOVED_PRIOR) / (n + LOVED_PRIOR)) : null;
  return { id: x.id, category: x.category, loved, n, s };
}
