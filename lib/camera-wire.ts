// CameraRecs' quick match inputs (lib/camera-match.ts), built on the server from each camera's review tags and the
// catalogue's sensor and mount columns (lib/spec-filters/camera.ts), as lib/monitor-wire.ts does for MonitorRecs.
import type { CameraPart, CameraWire } from "./camera-match";
import filters from "./spec-filters/camera";

const [sensorF, mountF] = filters;
/** The tags that speak for or against each part (lib/niche/camera.ts tags). */
export const PART_TAGS: Record<CameraPart, { pos: string[]; neg: string[] }> = {
  image: { pos: ["great image quality", "great colours"], neg: [] },
  af: { pos: ["fast autofocus"], neg: ["autofocus issues"] },
  lowlight: { pos: ["great low light"], neg: [] },
  video: { pos: ["great video", "great stabilisation"], neg: ["overheating"] },
  handling: { pos: ["great handling"], neg: ["clunky menus"] },
  portable: { pos: ["compact"], neg: ["heavy"] },
  reliable: { pos: [], neg: ["build quality issues", "poor battery life", "overheating"] },
  value: { pos: ["great value"], neg: ["overpriced"] },
};
const PARTS = Object.keys(PART_TAGS) as CameraPart[];
/** Smoothing: every part starts as if one voice said "fine" (50), so one tag never decides it. A part with only
 *  complaints (reliable) starts higher: silence there is good news. */
const PRIOR = 1, QUIET_PARTS = new Set<CameraPart>(["reliable"]);
/** How loved starts as if 3 people were mixed, so 3 happy owners don't outrank 40 mostly happy ones. */
const LOVED_PRIOR = 3;

/** The catalogue's sensor group and whether the lens is built in; unknown stays null. */
export function specOf(p: { balance?: string | null; core?: string | null }) {
  const x = p as Record<string, unknown>, m = mountF.classify(x);
  return { sensor: sensorF.classify(x)[0] ?? null, fixed: m.length ? m.includes("fixed") : null };
}
const SENSOR_LABEL = new Map(sensorF.groups.map(g => [g.key, g.label]));
/** The sensor label the list's second filter shows ("Full-frame"), or null. */
export const sensorOf = (p: { balance?: string | null }) => { const k = sensorF.classify(p as Record<string, unknown>)[0]; return k ? SENSOR_LABEL.get(k) ?? null : null; };
export const SENSOR_LABELS = sensorF.groups.map(g => g.label);

export type WireInput = {
  id: string; category: string | null; balance: string | null; core: string | null;
  /** Owner reviews and web summaries: their tags and overall sentiment. */ opinions: { tags: string[]; sentiment: "positive" | "mixed" | "negative" | null }[];
};
export function cameraWire(x: WireInput): CameraWire {
  const acc = Object.fromEntries(PARTS.map(k => [k, { sum: 0, n: 0 }])) as Record<CameraPart, { sum: number; n: number }>;
  for (const o of x.opinions) for (const k of PARTS) {
    const t = PART_TAGS[k], pos = o.tags.some(g => t.pos.includes(g)), neg = o.tags.some(g => t.neg.includes(g));
    if (pos !== neg) { acc[k].sum += pos ? 100 : 0; acc[k].n += 1; }
  }
  const s: CameraWire["s"] = {};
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
