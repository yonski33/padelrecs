// FragranceRecs' quick match inputs (lib/fragrance-match.ts FragranceWire), worked out on the server from what the site
// already has: who each fragrance is sold for, the tags on wearer reviews and web summaries and, once creator reviews are
// imported (drizzle/0039-0040), each reviewer's word per part and their overall take. Pure: plain inputs in, so tests feed
// plain objects. Shaped like SleepRecs' (lib/sleep-wire.ts).
import type { FragrancePart, FragranceWire } from "./fragrance-match";

/** The tags that speak for or against each part (lib/niche/fragrance.ts tags). */
export const PART_TAGS: Record<FragrancePart, { pos: string[]; neg: string[] }> = {
  daily: { pos: ["versatile"], neg: [] },
  office: { pos: ["office-safe"], neg: ["strong projection"] },
  date: { pos: ["date night", "compliment getter"], neg: [] },
  summer: { pos: ["summer", "fresh"], neg: [] },
  winter: { pos: ["winter", "sweet"], neg: [] },
  lasting: { pos: ["long-lasting", "strong projection"], neg: ["fades fast", "weak projection"] },
  value: { pos: ["great value"], neg: ["overpriced", "smells cheap"] },
};
const PARTS = Object.keys(PART_TAGS) as FragrancePart[];
/** The creator card attribute keys (lib/thread/creators.ts FRAGRANCE_ATTRS) behind each part. "scent" backs no part: how
 *  much a reviewer likes the smell is their overall take, which already counts in `loved`. */
const ATTR_PART: Partial<Record<string, FragrancePart>> = { longevity: "lasting", projection: "lasting", versatility: "daily", compliments: "date", value: "value" };
/** A reviewer's word as a 0-100 score (lib/thread/creators.ts WORDS). */
const WORD_SCORE: Record<string, number> = { Excellent: 100, Great: 85, Good: 65, Okay: 40, Weak: 10 };
/** Smoothing: every part starts as if one voice said "fine" (50), so one tag never decides it. */
const PRIOR = 1;
/** How loved starts as if 3 people were mixed, so 3 happy wearers don't outrank 40 mostly happy ones. */
const LOVED_PRIOR = 3;

export type WireInput = {
  id: string; category: string | null;
  /** Wearer reviews and web summaries: their tags and overall sentiment. */ opinions: { tags: string[]; sentiment: "positive" | "mixed" | "negative" | null }[];
  /** Creator reviews: their words per part and their take. */ creators?: { attrs: Partial<Record<string, string>>; stance: "pos" | "mix" | "neg" }[];
};
export function fragranceWire(x: WireInput): FragranceWire {
  const acc = Object.fromEntries(PARTS.map(k => [k, { sum: 0, n: 0 }])) as Record<FragrancePart, { sum: number; n: number }>;
  for (const o of x.opinions) for (const k of PARTS) {
    const t = PART_TAGS[k], pos = o.tags.some(g => t.pos.includes(g)), neg = o.tags.some(g => t.neg.includes(g));
    if (pos !== neg) { acc[k].sum += pos ? 100 : 0; acc[k].n += 1; }
  }
  for (const c of x.creators ?? []) for (const [a, w] of Object.entries(c.attrs)) {
    const k = ATTR_PART[a]; if (k && w && WORD_SCORE[w] != null) { acc[k].sum += WORD_SCORE[w]; acc[k].n += 1; }
  }
  const s: FragranceWire["s"] = {};
  for (const k of PARTS) if (acc[k].n) s[k] = [Math.round((acc[k].sum + 50 * PRIOR) / (acc[k].n + PRIOR)), acc[k].n];
  // How loved: loved counts fully, mixed half, from opinions and creator takes, smoothed (LOVED_PRIOR); none under 2 voices.
  let pos = 0, mix = 0, n = 0;
  for (const o of x.opinions) if (o.sentiment) { n++; if (o.sentiment === "positive") pos++; else if (o.sentiment === "mixed") mix++; }
  for (const c of x.creators ?? []) { n++; if (c.stance === "pos") pos++; else if (c.stance === "mix") mix++; }
  const loved = n >= 2 ? Math.round(100 * (pos + mix / 2 + 0.5 * LOVED_PRIOR) / (n + LOVED_PRIOR)) : null;
  return { id: x.id, category: x.category, loved, n, s };
}
