// RunningRecs' shoe versions (2026-12-03, the v3 port). Makers number versions (Pegasus 41, Pegasus 42) and the catalogue has
// no year (every row says 2026), so a shoe is an older version when the same brand has the same name with a higher number at
// the end ("Nike Pegasus 41" < "Nike Pegasus 42"; "Nike Pegasus Plus" < "Nike Pegasus Plus 2"). Older versions keep their page
// and leave the lists, as older generations do on LaptopRecs. Names that differ in any other word stay apart on purpose
// ("Nike Air Zoom Pegasus 39" is not matched to "Nike Pegasus 42"): a wrong match would hide a current shoe.
import specFilters from "./spec-filters/running";

const split = (name: string) => { const m = name.trim().match(/^(.*\S)\s+(\d{1,2})$/); return m ? { base: m[1]!.toLowerCase(), v: Number(m[2]) } : { base: name.trim().toLowerCase(), v: 1 }; };
/** The ids of shoes a newer numbered version of which is in the catalogue. */
export function olderShoes(shoes: { id: string; name: string; brandId: string }[]): Set<string> {
  const top = new Map<string, number>();
  for (const s of shoes) { const { base, v } = split(s.name), k = `${s.brandId}|${base}`; top.set(k, Math.max(top.get(k) ?? 0, v)); }
  return new Set(shoes.filter(s => { const { base, v } = split(s.name); return (top.get(`${s.brandId}|${base}`) ?? 0) > v; }).map(s => s.id));
}

/** The drop band as the catalogue's second filter (lib/spec-filters/running.ts, owner-approved 2026-11-14). */
export const DROP_BANDS = ["Zero drop", "Low drop", "Mid drop", "High drop"] as const;
export type DropBand = (typeof DROP_BANDS)[number];
const DROP_WORD: Record<string, DropBand> = { zero: "Zero drop", low: "Low drop", mid: "Mid drop", high: "High drop" };
const drop = specFilters.find(f => f.id === "drop")!;
export const dropBand = (p: { core?: string | null }): DropBand | null => DROP_WORD[drop.classify({ core: p.core })[0] ?? ""] ?? null;
