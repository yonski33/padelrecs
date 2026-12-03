/*
 * RunningRecs' Thread copy (2026-12-03, the v3 port on the PickleballRecs template), the same shape as lib/thread/copy.ts,
 * which picks this file on NICHE=running.
 *
 * No Thread guides yet: the five guide slots all point at the live /guide page (lib/thread/look.ts RUNNING_GUIDES, which keeps
 * its own page). Running guides in the Thread look are a writing job for the in-house writer and checker (owner rule
 * 2026-11-26), not copy made up here. Info pages: padel's live text with the site's words swapped in, as on CoffeeRecs.
 */
import type { GuideCopy, InfoCopy } from "./copy";

/** One label per slot; every slot is the one /guide page for now. */
export const RN_GUIDE_LINK_LABELS: Record<GuideCopy["key"], string> = {
  racket: "Running shoes, decoded",
  beginner: "Running shoes, decoded",
  shape: "Running shoes, decoded",
  side: "Running shoes, decoded",
  elbow: "Running shoes, decoded",
};
export const RN_GUIDES: GuideCopy[] = [];

/** Padel's live words → running's, for the info pages. Order matters (the site name and longer phrases first). */
const SWAPS: [RegExp, string][] = [[/PadelRecs/g, "RunningRecs"], [/\bpadel rackets\b/g, "running shoes"], [/\bpadel racket\b/g, "running shoe"], [/\bPadel rackets\b/g, "Running shoes"],
  [/\bpadel\b/g, "running"], [/\bPadel\b/g, "Running"], [/\brackets\b/g, "shoes"], [/\bracket\b/g, "shoe"], [/\bRackets\b/g, "Shoes"], [/\bRacket\b/g, "Shoe"],
  [/\bplayers\b/g, "runners"], [/\bplayer\b/g, "runner"], [/\bPlayers\b/g, "Runners"], [/\bPlayer\b/g, "Runner"], [/\bplayed\b/g, "run in"], [/\bplay\b/g, "run"]];
export const toRunning = (t: string) => SWAPS.reduce((s, [re, to]) => s.replace(re, to), t);
const swapDeep = <T,>(v: T): T => (typeof v === "string" ? toRunning(v) : Array.isArray(v) ? v.map(swapDeep)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [toRunning(k), swapDeep(x)])) : v) as T;
export const runningInfo = (padel: InfoCopy[]): InfoCopy[] => swapDeep(padel);
