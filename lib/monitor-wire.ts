// MonitorRecs' quick match inputs (lib/monitor-match.ts), built on the server from each monitor's review tags and the
// catalogue's screen column (lib/spec-filters/monitor.ts), as lib/keyboard-wire.ts does for KeyboardRecs.
import type { MonitorPart, MonitorWire } from "./monitor-match";
import filters from "./spec-filters/monitor";

const [sizeF, resF, hzF] = filters;
/** The tags that speak for or against each part (lib/niche/monitor.ts tags). */
export const PART_TAGS: Record<MonitorPart, { pos: string[]; neg: string[] }> = {
  picture: { pos: ["great picture"], neg: ["backlight bleed"] },
  text: { pos: ["sharp text"], neg: ["text fringing"] },
  hdr: { pos: ["great HDR"], neg: [] },
  motion: { pos: ["smooth motion"], neg: [] },
  build: { pos: ["solid build"], neg: ["durability issues"] },
  reliable: { pos: [], neg: ["quality control issues", "durability issues", "burn-in", "connection issues"] },
  software: { pos: [], neg: ["bad software"] },
  value: { pos: ["great value"], neg: ["overpriced"] },
};
const PARTS = Object.keys(PART_TAGS) as MonitorPart[];
/** Smoothing: every part starts as if one voice said "fine" (50), so one tag never decides it. A part with only
 *  complaints (reliable, software) starts higher: silence there is good news. */
const PRIOR = 1, QUIET_PARTS = new Set<MonitorPart>(["reliable", "software"]);
/** How loved starts as if 3 people were mixed, so 3 happy owners don't outrank 40 mostly happy ones. */
const LOVED_PRIOR = 3;
/** Refresh tiers that count as high refresh (144 Hz and up). */
const FAST = new Set(["180", "240", "400", "480"]);

/** The catalogue's size group, resolution label and whether it reaches 144 Hz; unknown stays null. */
export function specOf(p: { surface?: string | null }) {
  const x = p as Record<string, unknown>, hz = hzF.classify(x);
  return { size: sizeF.classify(x)[0] ?? null, fast: hz.length ? hz.some(h => FAST.has(h)) : null };
}
const RES_LABEL = new Map(resF.groups.map(g => [g.key, g.label]));
/** The resolution label the list's second filter shows ("4K UHD"), or null. */
export const resolutionOf = (p: { surface?: string | null }) => { const k = resF.classify(p as Record<string, unknown>)[0]; return k ? RES_LABEL.get(k) ?? null : null; };
export const RESOLUTIONS = resF.groups.map(g => g.label);

export type WireInput = {
  id: string; category: string | null; surface: string | null;
  /** Owner reviews and web summaries: their tags and overall sentiment. */ opinions: { tags: string[]; sentiment: "positive" | "mixed" | "negative" | null }[];
};
export function monitorWire(x: WireInput): MonitorWire {
  const acc = Object.fromEntries(PARTS.map(k => [k, { sum: 0, n: 0 }])) as Record<MonitorPart, { sum: number; n: number }>;
  for (const o of x.opinions) for (const k of PARTS) {
    const t = PART_TAGS[k], pos = o.tags.some(g => t.pos.includes(g)), neg = o.tags.some(g => t.neg.includes(g));
    if (pos !== neg) { acc[k].sum += pos ? 100 : 0; acc[k].n += 1; }
  }
  const s: MonitorWire["s"] = {};
  for (const k of PARTS) if (acc[k].n) {
    const start = QUIET_PARTS.has(k) ? 75 : 50;
    // A complaint-only part: every opinion that doesn't complain counts as a quiet "fine" (75).
    const n = QUIET_PARTS.has(k) ? x.opinions.length : acc[k].n, sum = QUIET_PARTS.has(k) ? acc[k].sum + 75 * (x.opinions.length - acc[k].n) : acc[k].sum;
    s[k] = [Math.round((sum + start * PRIOR) / (n + PRIOR)), acc[k].n];
  }
  let pos = 0, mix = 0, n = 0;
  for (const o of x.opinions) if (o.sentiment) { n++; if (o.sentiment === "positive") pos++; else if (o.sentiment === "mixed") mix++; }
  const loved = n >= 2 ? Math.round(100 * (pos + mix / 2 + 0.5 * LOVED_PRIOR) / (n + LOVED_PRIOR)) : null;
  return { id: x.id, category: x.category, ...specOf(x), loved, n, s };
}
