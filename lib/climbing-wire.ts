// ClimbingRecs' quick match inputs (lib/climbing-match.ts), built on the server from each product's review tags and the
// catalogue's Type column (lib/spec-filters/climbing.ts), as lib/camera-wire.ts does for CameraRecs.
import type { ClimbingPart, ClimbingWire } from "./climbing-match";
import filters from "./spec-filters/climbing";

/** The tags that speak for or against each part (lib/niche/climbing.ts tags). */
export const PART_TAGS: Record<ClimbingPart, { pos: string[]; neg: string[] }> = {
  comfort: { pos: ["comfortable"], neg: ["painful"] },
  edging: { pos: ["precise edging"], neg: [] },
  hooks: { pos: ["great heel hooks", "great toe hooks"], neg: [] },
  sensitive: { pos: ["sensitive"], neg: [] },
  rubber: { pos: ["sticky rubber"], neg: [] },
  durable: { pos: ["durable"], neg: ["wears out fast"] },
  belay: { pos: ["smooth belaying"], neg: [] },
  light: { pos: ["lightweight"], neg: ["heavy"] },
  value: { pos: ["great value"], neg: ["overpriced"] },
};
const PARTS = Object.keys(PART_TAGS) as ClimbingPart[];
/** Smoothing: every part starts as if one voice said "fine" (50), so one tag never decides it. */
const PRIOR = 1;
/** How loved starts as if 3 people were mixed, so 3 happy climbers don't outrank 40 mostly happy ones. */
const LOVED_PRIOR = 3;

/** The list's Type filter, per category (shoe closure, rope rating, belay device type); null for the rest. */
export function typeOf(p: { shape?: string | null; balance?: string | null }): { key: string; label: string } | null {
  for (const f of filters) {
    if (f.categories && !f.categories.includes(p.shape ?? "")) continue;
    const k = f.classify(p as Record<string, unknown>)[0];
    const g = k ? f.groups.find(x => x.key === k) : undefined;
    if (g) return { key: `${f.id}:${g.key}`, label: g.label };
  }
  return null;
}
/** The Type labels in the list's order. */
export const TYPE_LABELS = filters.flatMap(f => f.groups.map(g => g.label));

export type WireInput = {
  id: string; category: string | null; balance: string | null;
  /** Climber reviews and web summaries: their tags and overall sentiment. */ opinions: { tags: string[]; sentiment: "positive" | "mixed" | "negative" | null }[];
};
export function climbingWire(x: WireInput): ClimbingWire {
  const acc = Object.fromEntries(PARTS.map(k => [k, { sum: 0, n: 0 }])) as Record<ClimbingPart, { sum: number; n: number }>;
  for (const o of x.opinions) for (const k of PARTS) {
    const t = PART_TAGS[k], pos = o.tags.some(g => t.pos.includes(g)), neg = o.tags.some(g => t.neg.includes(g));
    if (pos !== neg) { acc[k].sum += pos ? 100 : 0; acc[k].n += 1; }
  }
  const s: ClimbingWire["s"] = {};
  for (const k of PARTS) if (acc[k].n) s[k] = [Math.round((acc[k].sum + 50 * PRIOR) / (acc[k].n + PRIOR)), acc[k].n];
  let pos = 0, mix = 0, n = 0;
  for (const o of x.opinions) if (o.sentiment) { n++; if (o.sentiment === "positive") pos++; else if (o.sentiment === "mixed") mix++; }
  const loved = n >= 2 ? Math.round(100 * (pos + mix / 2 + 0.5 * LOVED_PRIOR) / (n + LOVED_PRIOR)) : null;
  return { id: x.id, category: x.category, type: typeOf({ shape: x.category, balance: x.balance })?.key ?? null, loved, n, s };
}
