// CameraRecs' quick match (its home, catalogue and "Is it right for me?", 2026-12-04, the redesign port): what you shoot,
// the sensor size you want and whether you want to swap lenses, matched on what owners and reviewers say about each camera
// (its tags, lib/camera-wire.ts), its category and the catalogue's own sensor and mount columns (lib/spec-filters/camera.ts).
// Pure and small, so the lists re-rank in the browser on every tap (instant filters) and tests feed plain objects. Shaped
// like MonitorRecs' (lib/monitor-match.ts); the weights wait for the owner's yardstick check.

export type CameraUse = "travel" | "action" | "video";
/** Sensor picks over lib/spec-filters/camera.ts sensor groups (medium, ff, apsc, mft, 1in, small). */
export type CameraSensor = "ff" | "apsc" | "mft" | "small";
export type CameraPicks = { use: CameraUse | null; sensor: CameraSensor | null; lenses: boolean };
export const NO_CAMERA_PICKS: CameraPicks = { use: null, sensor: null, lenses: false };
export const cameraPickedAny = (p: CameraPicks) => !!(p.use || p.sensor || p.lenses);
/** The parts a camera is judged on, from the review tags (lib/niche/camera.ts tags). */
export type CameraPart = "image" | "af" | "lowlight" | "video" | "handling" | "portable" | "reliable" | "value";
/** What the catalogue says, null where unknown: a pick never drops a camera on an unknown. `sensor`: the spec filter's sensor
 *  group key; `fixed`: true (a built-in lens), false (an interchangeable-lens mount) or null. */
export type CameraWire = { id: string; category: string | null; sensor: string | null; fixed: boolean | null; loved: number | null; n: number;
  s: Partial<Record<CameraPart, [number, number]>> };

export const USES: [CameraUse, string][] = [["travel", "Travel & everyday"], ["action", "Wildlife & sports"], ["video", "Video & vlogging"]];
export const SENSORS: [CameraSensor, string][] = [["ff", "Full-frame or larger"], ["apsc", "APS-C"], ["mft", "Micro Four Thirds"], ["small", "1-inch or smaller"]];
const PARTS: Record<CameraUse, [CameraPart, number][]> = {
  travel: [["portable", 3], ["image", 2], ["handling", 1], ["reliable", 1]],
  action: [["af", 3], ["image", 1], ["handling", 1], ["reliable", 1]],
  video: [["video", 3], ["af", 1], ["portable", 1], ["reliable", 1]],
};
const SENSOR_GROUPS: Record<CameraSensor, string[]> = { ff: ["medium", "ff"], apsc: ["apsc"], mft: ["mft"], small: ["1in", "small"] };
const SENSOR_WORDS: Record<string, string> = { medium: "a medium format camera", ff: "a full-frame camera", apsc: "an APS-C camera", mft: "a Micro Four Thirds camera",
  "1in": "a 1-inch class camera", small: "a small-sensor camera" };
const W_LOVED = 0.55, W_USE = 0.45, HARD_CAP = 54, WARN_CAP = 74, MIN_VOICES = 2;
/** With nothing said about the parts a use needs: a neutral start. The category then moves it (built for the use or not). */
const NO_PARTS = 60, FIT_BONUS = 10, MISFIT = 12;

const part = (w: CameraWire, k: CameraPart) => { const s = w.s[k]; return s && s[1] >= MIN_VOICES ? s[0] : null; };
/** Whether the category suits the use: true, false, or null (no lean either way). */
function builtFor(w: CameraWire, u: CameraUse): boolean | null {
  const c = w.category ?? "";
  if (u === "travel") return c === "Compact" ? true : c === "Action & 360" ? false : null;
  if (u === "action") return c === "Mirrorless" ? true : c === "Compact" || c === "Vlogging" || c === "Action & 360" ? false : null;
  return c === "Vlogging" ? true : null;
}
function useScore(w: CameraWire, u: CameraUse): number {
  let sum = 0, wt = 0;
  for (const [k, x] of PARTS[u]) { const s = part(w, k); if (s != null) { sum += s * x; wt += x; } }
  const fits = builtFor(w, u);
  return Math.max(0, Math.min(100, (wt ? sum / wt : NO_PARTS) + (fits ? FIT_BONUS : fits === false ? -MISFIT : 0)));
}

/** Why a camera can't be a strong fit for these picks: [hard reasons, softer warnings]. */
export function catches(w: CameraWire, p: CameraPicks): [string[], string[]] {
  const hard: string[] = [], warn: string[] = [];
  if (p.sensor && w.sensor && !SENSOR_GROUPS[p.sensor].includes(w.sensor)) hard.push(`it is ${SENSOR_WORDS[w.sensor] ?? "another sensor size"}`);
  if (p.lenses && w.fixed === true) hard.push("it has a built-in lens");
  if (p.use === "video" && (part(w, "video") ?? 100) < 40) warn.push("owners report overheating or weak video");
  if (p.use === "action" && (part(w, "af") ?? 100) < 40) warn.push("owners report autofocus misses");
  if (p.use === "travel" && (part(w, "portable") ?? 100) < 40) warn.push("owners find it heavy to carry");
  return [hard, warn];
}
export type CameraMatch = { pct: number | null; hard: boolean; warn: boolean; reasons: string[]; strong: CameraPart[] };
export function cameraMatch(w: CameraWire, p: CameraPicks): CameraMatch {
  const [hard, warn] = catches(w, p);
  if (w.loved == null) return { pct: null, hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong: [] };
  let sum = w.loved * W_LOVED, wt = W_LOVED;
  const u = p.use ? useScore(w, p.use) : null;
  if (u != null) { sum += u * W_USE; wt += W_USE; }
  let pct = Math.round(sum / wt);
  if (hard.length) pct = Math.min(pct, HARD_CAP); else if (warn.length) pct = Math.min(pct, WARN_CAP);
  const keys = p.use ? PARTS[p.use].map(([k]) => k) : [];
  const strong = [...new Set(keys)].filter(k => (part(w, k) ?? 0) >= 65).sort((a, b) => part(w, b)! - part(w, a)!).slice(0, 2);
  return { pct: Math.max(0, Math.min(99, pct)), hard: hard.length > 0, warn: warn.length > 0, reasons: [...hard, ...warn], strong };
}
/** Ranked for the picks: hard mismatches last, then softer ones, then by match % and by how much backs it. */
export function rankCameras(wire: CameraWire[], p: CameraPicks, keep: (w: CameraWire) => boolean = () => true) {
  return wire.filter(keep).map(w => ({ w, m: cameraMatch(w, p) })).sort((a, b) =>
    Number(a.m.hard) - Number(b.m.hard) || Number(a.m.warn) - Number(b.m.warn) || (b.m.pct ?? -1) - (a.m.pct ?? -1) || b.w.n - a.w.n);
}
/** The fit bands (as lib/monitor-match.ts): Strong fit 75+, Worth a look 55-74. */
export const cameraFit = (pct: number | null) => pct === null ? "thin" as const : pct >= 75 ? "good" as const : pct >= 55 ? "maybe" as const : "no" as const;
/** The words for a strong part in a reason line. */
export const PART_WORDS: Record<CameraPart, string> = { image: "image quality", af: "autofocus", lowlight: "low-light shooting", video: "video", handling: "handling",
  portable: "size and weight", reliable: "reliability", value: "value" };
