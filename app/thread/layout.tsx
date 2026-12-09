import type { ReactNode } from "react";
import "./thread.css";
// SimRacingRecs' accent on the v3 pages (generated, scoped to .th-srv3; padel untouched).
import "./sr-colors.css";
import "./tn-colors.css";
// SkinRecs' own soft look on the v3 pages (scoped to .th-skin; padel untouched).
import "./skin-v3.css";
// RunningRecs' colours on the community look (scoped to .th-rn).
import "./running.css";
import "./v4.css";
import { niche } from "../../lib/niche";

// Indexable: Thread serves the live addresses (lib/thread/look.ts THREAD_DEFAULT); each page reuses the live page's metadata.

/** The handoff's fonts (README "Typography"): Barlow Condensed for headings and badges, Atkinson Hyperlegible for text, and a
 *  digits-only Barlow stacked first so numbers get a plain zero. React hoists the stylesheets into <head>. */
const FONTS = [
  "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Atkinson+Hyperlegible:wght@400;700&display=swap",
  "https://fonts.googleapis.com/css2?family=Barlow:wght@400;700&text=0123456789&display=swap",
];
/** DiscGolfRecs' own (design_handoff_discgolfrecs README "Design tokens"): Familjen Grotesk for headings and badges. */
const SITE_FONTS: Record<string, string[]> = { discgolf: ["https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@500;600;700&display=swap"],
  /** PadelRecs v3 (design_handoff_padelrecs_v3 README "Tokens"): Inter for text, Barlow Condensed up to 900 for headings. */
  padel: ["https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Barlow+Condensed:wght@800;900&display=swap"],
  /** AudioRecs (design_handoff_audiorecs README): Archivo Narrow for headings. */
  audio: ["https://fonts.googleapis.com/css2?family=Archivo+Narrow:wght@600;700&display=swap"] };
/** SimRacingRecs uses the PadelRecs v3 look (owner 2026-11-21), so the same fonts. */
SITE_FONTS.simracing = SITE_FONTS.padel;
/** TennisRecs too (owner 2026-11-21, v3 wave 2). */
SITE_FONTS.tennis = SITE_FONTS.padel;
/** PickleballRecs too (owner 2026-11-22: padel's fonts, its own colours). */
SITE_FONTS.pickleball = [...SITE_FONTS.padel!,
  /** The community home in DiscGolfRecs' look (owner 2026-12-03): Familjen Grotesk headings. */ SITE_FONTS.discgolf![0]!];
/** RunningRecs in PickleballRecs' community look (2026-12-03): its fonts and Familjen Grotesk headings, as DiscGolfRecs. */
SITE_FONTS.running = SITE_FONTS.pickleball;
/** CoffeeRecs on PickleballRecs' look (2026-11-28, the v3 port). */
SITE_FONTS.coffee = SITE_FONTS.padel;
/** KeyboardRecs on PickleballRecs' look (2026-12-03, the redesign port). */
SITE_FONTS.keyboard = SITE_FONTS.padel;
/** MonitorRecs on the same look (2026-12-03, the redesign port). */
SITE_FONTS.monitor = SITE_FONTS.padel;
/** CameraRecs on the same look (2026-12-04, the redesign port). */
SITE_FONTS.camera = SITE_FONTS.padel;
/** SleepRecs on the same look (2026-12-09, the redesign port). */
SITE_FONTS.sleep = SITE_FONTS.padel;
/** FragranceRecs on the same look (2026-12-10, the redesign port). */
SITE_FONTS.fragrance = SITE_FONTS.padel;
/** ClimbingRecs on the same look (2026-12-09, the redesign port). */
SITE_FONTS.climbing = SITE_FONTS.padel;
/** LaptopRecs on PickleballRecs' look (owner 2026-11-24: pickleball is the default copy for every site). */
SITE_FONTS.laptop = SITE_FONTS.padel;
/** The v4 look (lib/thread/sites.ts V4_SITES): Schibsted Grotesk everywhere. */
SITE_FONTS.pickleball = [...SITE_FONTS.pickleball, "https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700;800&display=swap"];
/** SkinRecs in DiscGolfRecs' look too (owner 2026-12-03): Familjen Grotesk headings. */
SITE_FONTS.skin = [SITE_FONTS.discgolf![0]!];

export default function ThreadLayout({ children }: { children: ReactNode }) {
  return <>
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin=""/>
    {[...FONTS, ...(SITE_FONTS[niche.id] ?? [])].map(href => <link key={href} rel="stylesheet" href={href} precedence="default"/>)}
    {children}
  </>;
}
