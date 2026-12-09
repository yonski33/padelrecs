/*
 * SleepRecs' Thread copy (2026-12-09, the redesign port on the PickleballRecs template), the same shape as lib/thread/copy.ts,
 * which picks this file on NICHE=sleep.
 *
 * No guides yet: SleepRecs has no live guide page either, so the header and the rankings leave guide links out
 * (lib/thread/look.ts guidesOn). Sleep guides are a writing job for the in-house writer and checker (owner rule
 * 2026-11-26), not copy made up here. Info pages: padel's live text with the site's words swapped in, as on CameraRecs.
 */
import type { GuideCopy, InfoCopy } from "./copy";

/** One label per slot; no slot is linked while the site has no guides. */
export const SL_GUIDE_LINK_LABELS: Record<GuideCopy["key"], string> = {
  racket: "Sleep guide",
  beginner: "Sleep guide",
  shape: "Sleep guide",
  side: "Sleep guide",
  elbow: "Sleep guide",
};
export const SL_GUIDES: GuideCopy[] = [];

/** Padel's live words → sleep's, for the info pages. Order matters (the site name and longer phrases first). */
const SWAPS: [RegExp, string][] = [[/PadelRecs/g, "SleepRecs"], [/\bpadel rackets\b/g, "sleep products"], [/\bpadel racket\b/g, "sleep product"], [/\bPadel rackets\b/g, "Sleep products"],
  [/\bpadel\b/g, "sleep"], [/\bPadel\b/g, "Sleep"], [/\brackets\b/g, "products"], [/\bracket\b/g, "product"], [/\bRackets\b/g, "Products"], [/\bRacket\b/g, "Product"],
  [/\bplayers\b/g, "sleepers"], [/\bplayer\b/g, "sleeper"], [/\bPlayers\b/g, "Sleepers"], [/\bPlayer\b/g, "Sleeper"], [/\bplayed\b/g, "slept on"], [/\bplay\b/g, "sleep"]];
export const toSleep = (t: string) => SWAPS.reduce((s, [re, to]) => s.replace(re, to), t);
const swapDeep = <T,>(v: T): T => (typeof v === "string" ? toSleep(v) : Array.isArray(v) ? v.map(swapDeep)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [toSleep(k), swapDeep(x)])) : v) as T;
export const sleepInfo = (padel: InfoCopy[]): InfoCopy[] => swapDeep(padel);
