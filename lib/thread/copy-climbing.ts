/*
 * ClimbingRecs' Thread copy (2026-12-09, the redesign port on the PickleballRecs template), the same shape as lib/thread/copy.ts,
 * which picks this file on NICHE=climbing.
 *
 * No guides yet: ClimbingRecs has no live guide page either, so the header and the rankings leave guide links out
 * (lib/thread/look.ts guidesOn). Climbing guides are a writing job for the in-house writer and checker (owner rule
 * 2026-11-26), not copy made up here. Info pages: padel's live text with the site's words swapped in, as on CoffeeRecs.
 */
import type { GuideCopy, InfoCopy } from "./copy";

/** One label per slot; no slot is linked while the site has no guides. */
export const CL_GUIDE_LINK_LABELS: Record<GuideCopy["key"], string> = {
  racket: "Climbing gear guide",
  beginner: "Climbing gear guide",
  shape: "Climbing gear guide",
  side: "Climbing gear guide",
  elbow: "Climbing gear guide",
};
export const CL_GUIDES: GuideCopy[] = [];

/** Padel's live words → climbing gear's, for the info pages. Order matters (the site name and longer phrases first). */
const SWAPS: [RegExp, string][] = [[/PadelRecs/g, "ClimbingRecs"], [/\bpadel rackets\b/g, "climbing gear"], [/\bpadel racket\b/g, "product"], [/\bPadel rackets\b/g, "Climbing gear"],
  [/\bpadel\b/g, "climbing"], [/\bPadel\b/g, "Climbing"], [/\brackets\b/g, "products"], [/\bracket\b/g, "product"], [/\bRackets\b/g, "Products"], [/\bRacket\b/g, "Product"],
  [/\bplayers\b/g, "climbers"], [/\bplayer\b/g, "climber"], [/\bPlayers\b/g, "Climbers"], [/\bPlayer\b/g, "Climber"], [/\bplayed\b/g, "climbed with"], [/\bplay\b/g, "climb"]];
export const toClimbing = (t: string) => SWAPS.reduce((s, [re, to]) => s.replace(re, to), t);
const swapDeep = <T,>(v: T): T => (typeof v === "string" ? toClimbing(v) : Array.isArray(v) ? v.map(swapDeep)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [toClimbing(k), swapDeep(x)])) : v) as T;
export const climbingInfo = (padel: InfoCopy[]): InfoCopy[] => swapDeep(padel);
