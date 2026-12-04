// RunningRecs' shoe versions (2026-12-03, the v3 port; matching widened 2026-12-04). Makers number versions (Pegasus 41,
// Pegasus 42) and the catalogue has no year (every row says 2026), so a shoe is an older version when the same brand has the
// same model with a higher number at the end. Older versions keep their page and leave the lists, as older generations do on
// LaptopRecs. The number may be "v5" (FuelCell Rebel v4 < v5) or attached to the name (Adizero SL < SL2), hyphens are spaces
// (Gel-Nimbus 25 < Gel Nimbus 28), and the makers' own prefix words that come and go are ignored (Fresh Foam X 1080 v14 <
// 1080 v15, FuelCell SuperComp Elite v5 < SuperComp Elite v6, Air Zoom Pegasus 39 < Pegasus 42). Any other word keeps names
// apart on purpose (Pegasus Plus is not a Pegasus): a wrong match would hide a current shoe. Lines renamed without a number
// are listed by hand in RENAMED.
import specFilters from "./spec-filters/running";

const PREFIX = /\b(fresh foam x|fuelcell|air zoom|zoomx)\b/g;
/** Older shoe -> its successor, for lines renamed without a plain version number (both must be in the catalogue). */
const RENAMED: Record<string, string> = {
  "ASICS Metaspeed Edge Paris": "ASICS Metaspeed Edge Tokyo",
  "ASICS Metaspeed Sky Paris": "ASICS Metaspeed Sky Tokyo",
  "Brooks Hyperion Tempo": "Brooks Hyperion 3",
  "On Cloudmonster Hyper": "On Cloudmonster 3 Hyper",
  "Nike ZoomX Vaporfly NEXT% 2": "Nike Vaporfly 3",
};
const split = (name: string) => {
  const n = name.trim().toLowerCase().replace(/-/g, " ").replace(PREFIX, " ").replace(/\s+/g, " ").trim();
  const m = n.match(/^(.*\S)\s+v?(\d{1,2})$/) ?? n.match(/^(.*[a-z]{2})(\d{1,2})$/);
  return m ? { base: m[1]!, v: Number(m[2]) } : { base: n, v: 1 };
};
/** The ids of shoes a newer version of which is in the catalogue. */
export function olderShoes(shoes: { id: string; name: string; brandId: string }[]): Set<string> {
  const top = new Map<string, number>(), names = new Set(shoes.map(s => s.name.trim()));
  for (const s of shoes) { const { base, v } = split(s.name), k = `${s.brandId}|${base}`; top.set(k, Math.max(top.get(k) ?? 0, v)); }
  return new Set(shoes.filter(s => { const { base, v } = split(s.name), next = RENAMED[s.name.trim()];
    return (top.get(`${s.brandId}|${base}`) ?? 0) > v || (next !== undefined && names.has(next)); }).map(s => s.id));
}

/** The drop band as the catalogue's second filter (lib/spec-filters/running.ts, owner-approved 2026-11-14). */
export const DROP_BANDS = ["Zero drop", "Low drop", "Mid drop", "High drop"] as const;
export type DropBand = (typeof DROP_BANDS)[number];
const DROP_WORD: Record<string, DropBand> = { zero: "Zero drop", low: "Low drop", mid: "Mid drop", high: "High drop" };
const drop = specFilters.find(f => f.id === "drop")!;
export const dropBand = (p: { core?: string | null }): DropBand | null => DROP_WORD[drop.classify({ core: p.core })[0] ?? ""] ?? null;
