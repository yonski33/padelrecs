/*
 * KeyboardRecs' Thread copy (2026-12-03, the redesign port on the PickleballRecs template), the same shape as lib/thread/copy.ts,
 * which picks this file on NICHE=keyboard.
 *
 * No guides yet: KeyboardRecs has no live guide page either, so the header and the rankings leave guide links out
 * (lib/thread/look.ts NO_GUIDE_SITES). Keyboard guides are a writing job for the in-house writer and checker (owner rule
 * 2026-11-26), not copy made up here. Info pages: padel's live text with the site's words swapped in, as on CoffeeRecs.
 */
import type { GuideCopy, InfoCopy } from "./copy";

/** One label per slot; no slot is linked while the site has no guides. */
export const KB_GUIDE_LINK_LABELS: Record<GuideCopy["key"], string> = {
  racket: "Keyboard guide",
  beginner: "Keyboard guide",
  shape: "Keyboard guide",
  side: "Keyboard guide",
  elbow: "Keyboard guide",
};
export const KB_GUIDES: GuideCopy[] = [];

/** Padel's live words → keyboards', for the info pages. Order matters (the site name and longer phrases first). */
const SWAPS: [RegExp, string][] = [[/PadelRecs/g, "KeyboardRecs"], [/\bpadel rackets\b/g, "keyboards"], [/\bpadel racket\b/g, "keyboard"], [/\bPadel rackets\b/g, "Keyboards"],
  [/\bpadel\b/g, "keyboard"], [/\bPadel\b/g, "Keyboard"], [/\brackets\b/g, "keyboards"], [/\bracket\b/g, "keyboard"], [/\bRackets\b/g, "Keyboards"], [/\bRacket\b/g, "Keyboard"],
  [/\bplayers\b/g, "owners"], [/\bplayer\b/g, "owner"], [/\bPlayers\b/g, "Owners"], [/\bPlayer\b/g, "Owner"], [/\bplayed\b/g, "used"], [/\bplay\b/g, "use"]];
export const toKeyboard = (t: string) => SWAPS.reduce((s, [re, to]) => s.replace(re, to), t);
const swapDeep = <T,>(v: T): T => (typeof v === "string" ? toKeyboard(v) : Array.isArray(v) ? v.map(swapDeep)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [toKeyboard(k), swapDeep(x)])) : v) as T;
export const keyboardInfo = (padel: InfoCopy[]): InfoCopy[] => swapDeep(padel);
