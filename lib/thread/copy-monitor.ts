/*
 * MonitorRecs' Thread copy (2026-12-03, the redesign port on the PickleballRecs template), the same shape as lib/thread/copy.ts,
 * which picks this file on NICHE=monitor.
 *
 * No guides yet: MonitorRecs has no live guide page either, so the header and the rankings leave guide links out
 * (lib/thread/look.ts guidesOn). Monitor guides are a writing job for the in-house writer and checker (owner rule
 * 2026-11-26), not copy made up here. Info pages: padel's live text with the site's words swapped in, as on CoffeeRecs.
 */
import type { GuideCopy, InfoCopy } from "./copy";

/** One label per slot; no slot is linked while the site has no guides. */
export const MN_GUIDE_LINK_LABELS: Record<GuideCopy["key"], string> = {
  racket: "Monitor guide",
  beginner: "Monitor guide",
  shape: "Monitor guide",
  side: "Monitor guide",
  elbow: "Monitor guide",
};
export const MN_GUIDES: GuideCopy[] = [];

/** Padel's live words → monitors', for the info pages. Order matters (the site name and longer phrases first). */
const SWAPS: [RegExp, string][] = [[/PadelRecs/g, "MonitorRecs"], [/\bpadel rackets\b/g, "monitors"], [/\bpadel racket\b/g, "monitor"], [/\bPadel rackets\b/g, "Monitors"],
  [/\bpadel\b/g, "monitor"], [/\bPadel\b/g, "Monitor"], [/\brackets\b/g, "monitors"], [/\bracket\b/g, "monitor"], [/\bRackets\b/g, "Monitors"], [/\bRacket\b/g, "Monitor"],
  [/\bplayers\b/g, "owners"], [/\bplayer\b/g, "owner"], [/\bPlayers\b/g, "Owners"], [/\bPlayer\b/g, "Owner"], [/\bplayed\b/g, "used"], [/\bplay\b/g, "use"]];
export const toMonitor = (t: string) => SWAPS.reduce((s, [re, to]) => s.replace(re, to), t);
const swapDeep = <T,>(v: T): T => (typeof v === "string" ? toMonitor(v) : Array.isArray(v) ? v.map(swapDeep)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [toMonitor(k), swapDeep(x)])) : v) as T;
export const monitorInfo = (padel: InfoCopy[]): InfoCopy[] => swapDeep(padel);
