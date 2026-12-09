/*
 * FragranceRecs' Thread copy (2026-12-10, the redesign port on the PickleballRecs template), the same shape as lib/thread/copy.ts,
 * which picks this file on NICHE=fragrance.
 *
 * No guides yet: FragranceRecs has no live guide page either, so the header and the rankings leave guide links out
 * (lib/thread/look.ts guidesOn). Fragrance guides are a writing job for the in-house writer and checker (owner rule
 * 2026-11-26), not copy made up here. Info pages: padel's live text with the site's words swapped in, as on CameraRecs.
 */
import type { GuideCopy, InfoCopy } from "./copy";

/** One label per slot; no slot is linked while the site has no guides. */
export const FR_GUIDE_LINK_LABELS: Record<GuideCopy["key"], string> = {
  racket: "Fragrance guide",
  beginner: "Fragrance guide",
  shape: "Fragrance guide",
  side: "Fragrance guide",
  elbow: "Fragrance guide",
};
export const FR_GUIDES: GuideCopy[] = [];

/** Padel's live words → fragrance's, for the info pages. Order matters (the site name and longer phrases first). */
const SWAPS: [RegExp, string][] = [[/PadelRecs/g, "FragranceRecs"], [/\bpadel rackets\b/g, "fragrances"], [/\bpadel racket\b/g, "fragrance"], [/\bPadel rackets\b/g, "Fragrances"],
  [/\bpadel\b/g, "fragrance"], [/\bPadel\b/g, "Fragrance"], [/\brackets\b/g, "fragrances"], [/\bracket\b/g, "fragrance"], [/\bRackets\b/g, "Fragrances"], [/\bRacket\b/g, "Fragrance"],
  [/\bplayers\b/g, "wearers"], [/\bplayer\b/g, "wearer"], [/\bPlayers\b/g, "Wearers"], [/\bPlayer\b/g, "Wearer"], [/\bplayed\b/g, "worn"], [/\bplay\b/g, "wear"]];
export const toFragrance = (t: string) => SWAPS.reduce((s, [re, to]) => s.replace(re, to), t);
const swapDeep = <T,>(v: T): T => (typeof v === "string" ? toFragrance(v) : Array.isArray(v) ? v.map(swapDeep)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [toFragrance(k), swapDeep(x)])) : v) as T;
export const fragranceInfo = (padel: InfoCopy[]): InfoCopy[] => swapDeep(padel);
