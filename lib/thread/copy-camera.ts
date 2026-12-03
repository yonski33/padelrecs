/*
 * CameraRecs' Thread copy (2026-12-04, the redesign port on the PickleballRecs template), the same shape as lib/thread/copy.ts,
 * which picks this file on NICHE=camera.
 *
 * No guides yet: CameraRecs has no live guide page either, so the header and the rankings leave guide links out
 * (lib/thread/look.ts guidesOn). Camera guides are a writing job for the in-house writer and checker (owner rule
 * 2026-11-26), not copy made up here. Info pages: padel's live text with the site's words swapped in, as on CoffeeRecs.
 */
import type { GuideCopy, InfoCopy } from "./copy";

/** One label per slot; no slot is linked while the site has no guides. */
export const CA_GUIDE_LINK_LABELS: Record<GuideCopy["key"], string> = {
  racket: "Camera guide",
  beginner: "Camera guide",
  shape: "Camera guide",
  side: "Camera guide",
  elbow: "Camera guide",
};
export const CA_GUIDES: GuideCopy[] = [];

/** Padel's live words → cameras', for the info pages. Order matters (the site name and longer phrases first). */
const SWAPS: [RegExp, string][] = [[/PadelRecs/g, "CameraRecs"], [/\bpadel rackets\b/g, "cameras"], [/\bpadel racket\b/g, "camera"], [/\bPadel rackets\b/g, "Cameras"],
  [/\bpadel\b/g, "camera"], [/\bPadel\b/g, "Camera"], [/\brackets\b/g, "cameras"], [/\bracket\b/g, "camera"], [/\bRackets\b/g, "Cameras"], [/\bRacket\b/g, "Camera"],
  [/\bplayers\b/g, "photographers"], [/\bplayer\b/g, "photographer"], [/\bPlayers\b/g, "Photographers"], [/\bPlayer\b/g, "Photographer"], [/\bplayed\b/g, "shot with"], [/\bplay\b/g, "shoot"]];
export const toCamera = (t: string) => SWAPS.reduce((s, [re, to]) => s.replace(re, to), t);
const swapDeep = <T,>(v: T): T => (typeof v === "string" ? toCamera(v) : Array.isArray(v) ? v.map(swapDeep)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [toCamera(k), swapDeep(x)])) : v) as T;
export const cameraInfo = (padel: InfoCopy[]): InfoCopy[] => swapDeep(padel);
