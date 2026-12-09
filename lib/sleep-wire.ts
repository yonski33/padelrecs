// SleepRecs' quick match inputs (lib/sleep-match.ts SleepWire), worked out on the server from what the site already has: each
// product's category, the tags on owner reviews and web summaries and, once creator reviews are imported (drizzle/0039-0040),
// each reviewer's word per part and their overall take. Pure: plain inputs in, so tests feed plain objects. Shaped like
// CoffeeRecs' (lib/coffee-wire.ts).
import type { SleepPart, SleepWire } from "./sleep-match";

/** The tags that speak for or against each part (lib/niche/sleep.ts tags). */
export const PART_TAGS: Record<SleepPart, { pos: string[]; neg: string[] }> = {
  side: { pos: ["good for side sleepers"], neg: ["uncomfortable for side sleeping"] },
  back: { pos: ["good for back sleepers", "helped back pain"], neg: ["back pain"] },
  stomach: { pos: ["good for stomach sleepers"], neg: [] },
  relief: { pos: ["pressure relief", "added softness"], neg: ["too firm"] },
  support: { pos: ["great edge support", "good neck support", "good for heavier people"], neg: ["too soft", "poor edge support"] },
  cool: { pos: ["sleeps cool", "cools well", "breathable"], neg: ["sleeps hot", "too warm"] },
  motion: { pos: ["good motion isolation"], neg: ["motion transfer"] },
  durable: { pos: ["held up well", "holds shape"], neg: ["sagging", "body impressions", "flattened", "broke early", "pills", "quality control issues"] },
  value: { pos: ["great value", "worth the splurge"], neg: ["overpriced"] },
};
const PARTS = Object.keys(PART_TAGS) as SleepPart[];
/** The creator card attribute keys (lib/thread/creators.ts SLEEP_ATTRS) behind each part. */
const ATTR_PART: Partial<Record<string, SleepPart>> = { pressure: "relief", support: "support", edge: "support", cooling: "cool", motion: "motion", durability: "durable", value: "value" };
/** A reviewer's word as a 0-100 score (lib/thread/creators.ts WORDS). */
const WORD_SCORE: Record<string, number> = { Excellent: 100, Great: 85, Good: 65, Okay: 40, Weak: 10 };
/** Smoothing: every part starts as if one voice said "fine" (50), so one tag never decides it. */
const PRIOR = 1;
/** How loved starts as if 3 people were mixed, so 3 happy owners don't outrank 40 mostly happy ones. */
const LOVED_PRIOR = 3;

export type WireInput = {
  id: string; category: string | null;
  /** Owner reviews and web summaries: their tags and overall sentiment. */ opinions: { tags: string[]; sentiment: "positive" | "mixed" | "negative" | null }[];
  /** Creator reviews: their words per part and their take. */ creators?: { attrs: Partial<Record<string, string>>; stance: "pos" | "mix" | "neg" }[];
};
export function sleepWire(x: WireInput): SleepWire {
  const acc = Object.fromEntries(PARTS.map(k => [k, { sum: 0, n: 0 }])) as Record<SleepPart, { sum: number; n: number }>;
  for (const o of x.opinions) for (const k of PARTS) {
    const t = PART_TAGS[k], pos = o.tags.some(g => t.pos.includes(g)), neg = o.tags.some(g => t.neg.includes(g));
    if (pos !== neg) { acc[k].sum += pos ? 100 : 0; acc[k].n += 1; }
  }
  for (const c of x.creators ?? []) for (const [a, w] of Object.entries(c.attrs)) {
    const k = ATTR_PART[a]; if (k && w && WORD_SCORE[w] != null) { acc[k].sum += WORD_SCORE[w]; acc[k].n += 1; }
  }
  const s: SleepWire["s"] = {};
  for (const k of PARTS) if (acc[k].n) s[k] = [Math.round((acc[k].sum + 50 * PRIOR) / (acc[k].n + PRIOR)), acc[k].n];
  // How loved: loved counts fully, mixed half, from opinions and creator takes, smoothed (LOVED_PRIOR); none under 2 voices.
  let pos = 0, mix = 0, n = 0;
  for (const o of x.opinions) if (o.sentiment) { n++; if (o.sentiment === "positive") pos++; else if (o.sentiment === "mixed") mix++; }
  for (const c of x.creators ?? []) { n++; if (c.stance === "pos") pos++; else if (c.stance === "mix") mix++; }
  const loved = n >= 2 ? Math.round(100 * (pos + mix / 2 + 0.5 * LOVED_PRIOR) / (n + LOVED_PRIOR)) : null;
  return { id: x.id, category: x.category, loved, n, s };
}
