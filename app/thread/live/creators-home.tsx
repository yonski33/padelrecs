"use client";
// The creators home preview, top part (owner handoff "PickleballRecs Home Thread v6", 2026-11-22): the hero (paddle drawing,
// "The pickleball community" since 2026-12-03, the line, the review count pill), the quick match (I'm … | I want … · Arm
// comfort, the "quick match" sticker, Reset, "Not sure yet? fine-tune"), the fine-tune panel and chips, then "Top paddles
// right now" (ranked rows, sort menu, show more). The list state is the shared one (live/padel-list.tsx useRacketList): the
// same picks store, the real match engine for "% your match" and the same fine-tune filters, all in the browser on the rows
// the server sent. No score badge (owner rule: words, never scores); match % only after a pick.
import { useMemo, useState, type ReactNode } from "react";
import { type ThreadRow } from "../ui";
import { th } from "../../../lib/thread/look";
import { oneShape } from "../../../lib/thread/shape";
import { useRacketList, named, type Key } from "./padel-list";
import { RowLinks } from "./row-links";
import { LEVEL_OPTS, STYLE_OPTS, BUDGETS, styleLabel, type Level, type Style } from "./picks";
import { countsLine, opinionsLabel, siteSentiment } from "../../../lib/thread/site-sentiment";
import { W } from "../../../lib/thread/words";
import { niche } from "../../../lib/niche";
import { v4Site } from "../../../lib/thread/sites";
import { RacketSearch } from "../../racket-search";
/** The v4 look (owner handoff 2026-12-04): plain rank numbers, "N opinions", no level icons, "Fine-tune". */
const V4 = v4Site(niche.id);
import { LAPTOP_CATEGORIES } from "../../../lib/niche/laptop";
import { useLaptopListMatch } from "./laptop-match";
import type { LaptopWire } from "../../../lib/laptop-match";
import { useSkinListMatch } from "./skin-match";
import { useCoffeeListMatch } from "./coffee-match";
import { useAudioListMatch } from "./audio-match";
import type { AudioWire } from "../../../lib/audio-match";
import type { CoffeeWire } from "../../../lib/coffee-match";
import { useKeyboardListMatch } from "./keyboard-match";
import type { KeyboardWire } from "../../../lib/keyboard-match";
import { useMonitorListMatch } from "./monitor-match";
import type { MonitorWire } from "../../../lib/monitor-match";
import { useCameraListMatch } from "./camera-match";
import type { CameraWire } from "../../../lib/camera-match";
import { useSleepListMatch } from "./sleep-match";
import type { SleepWire } from "../../../lib/sleep-match";
import { useFragranceListMatch } from "./fragrance-match";
import type { FragranceWire } from "../../../lib/fragrance-match";
import { useClimbingListMatch } from "./climbing-match";
import type { ClimbingWire } from "../../../lib/climbing-match";
import { useRunningListMatch } from "./running-match";
import type { RunningWire } from "../../../lib/running-match";
import type { SkinWire } from "../../skin/rank";

const FIRST = 6, STEP = 10;
// The sport sites that joined the creators home on v4 (2026-12-05: DiscGolfRecs, then SimRacingRecs and TennisRecs) take their
// own quick-match words from the site's fit setup (live/picks.ts), as their catalogue bar does; PickleballRecs and PadelRecs keep theirs.
const OWN_PICKS = ["discgolf", "simracing", "tennis"].includes(niche.id);
const STYLES: [Style, string][] = OWN_PICKS ? STYLE_OPTS.map(v => [v, styleLabel(v)]) : [["control", "Control"], ["balance", "Balance"], ["power", "Power"]];
const HOME_BUDGETS = OWN_PICKS ? BUDGETS : [];
const ARM = niche.id === "simracing" ? "I race on console" : niche.id === "discgolf" ? "Slower arm" : "Arm comfort";
const LEVEL_WORD: Record<Level, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
export const LEVEL_ICON: Record<Level, ReactNode> = {
  beginner: <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M7 13V6M7 6C7 3 5 1.5 2 1.5 2 4.5 4 6 7 6zM7 7.5c0-2.5 1.8-4 5-4 0 3-2 4-5 4"/></svg>,
  intermediate: <svg width="12" height="15" viewBox="0 0 12 15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M7 1L1.5 8.5H6L5 14l5.5-7.5H6z"/></svg>,
  advanced: <svg width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M4 1h8l3 4-7 8-7-8zM1 5h14M6 1L5 5l3 8 3-8-1-4"/></svg>,
};
const SHAPES = ["Widebody", "Standard", "Elongated", "Hybrid"], FEELS = ["Soft", "Medium", "Hard"], TOP_BRANDS = 6;
/** The home's words and drawings per site (PickleballRecs is the template, owner 2026-11-24). `groups`: the fine-tune groups
 *  other than Brand, as [row key, title, values]. `line`: the hero's line, when it differs from pickleball's. Same shape as
 *  LaptopRecs' (#683), merged as one table. */
type HomeSite = { title: string; one: string; many: string; groups: [Key, string, string[]][]; art: ReactNode; rowIcon: ReactNode; line?: string;
  /** The community home (PickleballRecs, owner 2026-12-03): no "Praised for…" pill under the names, and the row link says
   *  "<Item> page ›" in place of "See reviews ›". */ community?: boolean };
// Owner 2026-12-03: PickleballRecs is a community site now, so its hero says so, like DiscGolfRecs (home-padel.tsx).
const PICKLEBALL_HOME: HomeSite = { community: true, title: "The pickleball community", line: "Real player opinions, votes, and comments on the top pickleball paddles.", one: "paddle", many: "paddles", groups: [["shape", "Shape", SHAPES], ["feel", "Feel", FEELS]],
  art: <svg className="tch-art" width="74" height="80" viewBox="0 0 74 80" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <ellipse cx="33" cy="30" rx="20" ry="24" transform="rotate(28 33 30)" fill="#fff"/>
            <g fill="currentColor" stroke="none">{[[27, 20], [35, 18], [24, 28], [32, 26], [40, 25], [29, 34], [37, 33], [26, 41], [34, 41]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1"/>)}</g>
            <path d="M20 51 L9 74 M15 49 L5 70 M26 53 L15 76"/><path d="M57 7 l3 -5 M63 15 l6 -3 M65 25 l6 1"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><ellipse cx="17" cy="12" rx="9" ry="10" transform="rotate(30 17 12)"/><path d="M11 20L4 28"/><g fill="currentColor" stroke="none"><circle cx="15" cy="9" r="1.2"/><circle cx="19" cy="9" r="1.2"/><circle cx="14" cy="13" r="1.2"/><circle cx="18" cy="13" r="1.2"/><circle cx="21" cy="12" r="1.2"/></g></svg> };
/** PadelRecs (2026-11-24): a padel racket (round perforated head, short throat) in the same line style; padel's shapes. Its
 *  creator reviews are YouTube; Reddit and forum posts are summed up on the racket pages. */
const PADEL_HOME: HomeSite = { title: "Every padel racket review, summed up", one: "racket", many: "rackets", groups: [["shape", "Shape", ["Round", "Teardrop", "Diamond", "Hybrid"]], ["feel", "Feel", FEELS]],
  line: "Reviews from YouTube and Reddit, read and summed up so you don't have to.",
  art: <svg className="tch-art" width="74" height="80" viewBox="0 0 74 80" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <ellipse cx="33" cy="28" rx="20" ry="22" transform="rotate(20 33 28)" fill="#fff"/>
    <g fill="currentColor" stroke="none">{[[27, 18], [35, 17], [23, 26], [31, 25], [39, 24], [27, 33], [35, 32], [31, 40]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2"/>)}</g>
    <path d="M24 49 L28 54 L20 74"/><path d="M57 7 l3 -5 M63 15 l6 -3 M65 25 l6 1"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><ellipse cx="17" cy="11" rx="9" ry="9.5"/><path d="M14 20l-1 2-7 6"/><g fill="currentColor" stroke="none"><circle cx="14" cy="8" r="1.2"/><circle cx="19" cy="8" r="1.2"/><circle cx="14" cy="13" r="1.2"/><circle cx="19" cy="13" r="1.2"/></g></svg> };
/** LaptopRecs: an open laptop in the same line style; Category in place of Shape, no Feel. */
/** LaptopRecs (2026-12-09, onto the monitor/keyboard community home): no "Praised for" pills, community hero words. */
const LAPTOP_HOME: HomeSite = { community: true, title: "Find your laptop", line: "Real opinions, votes, and comments on popular gaming, work and everyday laptops.", one: "laptop", many: "laptops", groups: [["shape", "Category", LAPTOP_CATEGORIES]],
  art: <svg className="tch-art" width="84" height="70" viewBox="0 0 84 70" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="14" y="8" width="56" height="38" rx="4" fill="#fff"/><path d="M21 16h20M21 23h30M21 30h14"/><path d="M4 52h76l-5 8H9z" fill="#fff"/><path d="M36 56h12"/>
    <path d="M74 4 l3 -4 M78 12 l5 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="6" width="20" height="14" rx="1.5"/><path d="M2 24h26l-2 3H4z"/></svg> };
/** SkinRecs (2026-11-26, onto the pickleball template in its own soft look): a jar in the same line style; Type (its product
 *  types) and Texture (what people report) in place of Shape and Feel. */
// Owner 2026-12-03: SkinRecs is a community site too, so its hero says so (never "users" or "players" on SkinRecs).
const SKIN_HOME: HomeSite = { community: true, title: "The skincare community", line: "Real opinions, votes, and comments on the top skincare products.", one: "product", many: "products",
  groups: [["shape", "Type", ["Cleanser", "Toner", "Serum", "Moisturizer", "Sunscreen", "Balm & ointment", "Eye cream", "Exfoliant", "Mask", "Treatment"]], ["feel", "Texture", ["Light", "Medium", "Rich"]]],
  art: <svg className="tch-art" width="70" height="80" viewBox="0 0 70 80" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="14" y="14" width="34" height="12" rx="3" fill="#fff"/><path d="M10 30h42v38a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#fff"/><path d="M19 44h24M19 52h16"/>
    <path d="M57 9 l3 -5 M62 18 l6 -2 M62 29 l6 2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="12" height="5" rx="1.5"/><path d="M7 10h16v14a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z"/><path d="M11 16h8"/></svg> };
/** DiscGolfRecs (2026-12-05, onto the creators home with v4): a disc in flight in the same line style; Type and Stability. */
const DISCGOLF_HOME: HomeSite = { community: true, title: "The disc golf community", line: "Real player opinions, votes, and comments on popular discs.", one: "disc", many: "discs",
  groups: [["shape", "Type", ["Distance driver", "Fairway driver", "Midrange", "Putter"]], ["feel", "Stability", ["Understable", "Stable", "Overstable"]]],
  art: <svg className="tch-art" width="80" height="70" viewBox="0 0 80 70" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <ellipse cx="38" cy="38" rx="30" ry="12" fill="#fff"/><ellipse cx="38" cy="36" rx="17" ry="5"/><path d="M66 10 l3 -5 M71 19 l6 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><ellipse cx="15" cy="16" rx="12" ry="5"/><ellipse cx="15" cy="15" rx="6" ry="2"/></svg> };
/** SimRacingRecs (2026-12-05, onto the creators home with v4): a steering wheel in the same line style; Type and Drive. */
const SIMRACING_HOME: HomeSite = { community: true, title: "The sim racing community", line: "Real racer opinions, votes, and comments on popular sim racing gear.", one: "product", many: "sim racing gear",
  groups: [["shape", "Type", ["Wheelbase", "Wheel", "Pedals", "Cockpit", "Shifter / handbrake"]], ["feel", "Drive", ["Direct drive", "Belt", "Gear"]]],
  art: <svg className="tch-art" width="80" height="76" viewBox="0 0 80 76" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="38" cy="40" r="28" fill="#fff"/><circle cx="38" cy="40" r="8"/><path d="M10 40h20M46 40h20M38 48v20"/><path d="M68 8 l3 -5 M73 17 l6 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="15" cy="15" r="11"/><circle cx="15" cy="15" r="3"/><path d="M4 15h8M18 15h8M15 18v8"/></svg> };
/** TennisRecs (2026-12-05, onto the creators home with v4): a racket in the same line style; head size and frame feel. */
const TENNIS_HOME: HomeSite = { community: true, title: "The tennis community", line: "Real player opinions, votes, and comments on popular tennis rackets.", one: "racket", many: "rackets",
  groups: [["shape", "Head size", ["Under 100 sq in", "100-103 sq in", "104 sq in +"]], ["feel", "Feel", ["Soft", "Medium", "Crisp"]]],
  art: <svg className="tch-art" width="74" height="80" viewBox="0 0 74 80" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <ellipse cx="33" cy="26" rx="18" ry="22" transform="rotate(20 33 26)" fill="#fff"/><path d="M26 18l14 10M24 26l14 10M30 12l-8 22M38 15l-8 22"/><path d="M26 47l-8 24"/><path d="M62 8 l3 -5 M67 17 l6 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><ellipse cx="17" cy="11" rx="8" ry="9" transform="rotate(20 17 11)"/><path d="M13 19l-5 9"/></svg> };
/** AudioRecs (2026-12-05, the template port): headphones in the same line style; Type (over-ear, on-ear, open-back, IEM,
 *  earbuds) and Sound in place of Shape and Feel. */
const AUDIO_HOME: HomeSite = { community: true, title: "Find your headphones", line: "Real opinions, votes, and comments on popular headphones, IEMs and earbuds.", one: "pair", many: "headphones",
  groups: [["shape", "Type", ["Over-ear", "On-ear", "Open-back", "IEM", "Earbuds"]], ["feel", "Sound", ["Warm", "Balanced", "Bright"]]],
  art: <svg className="tch-art" width="80" height="76" viewBox="0 0 80 76" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 46V36a26 26 0 0 1 52 0v10"/><rect x="6" y="44" width="14" height="22" rx="5" fill="#fff"/><rect x="56" y="44" width="14" height="22" rx="5" fill="#fff"/>
    <path d="M70 8 l3 -5 M74 17 l5 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 18v-4a10 10 0 0 1 20 0v4"/><rect x="3" y="17" width="6" height="9" rx="2"/><rect x="21" y="17" width="6" height="9" rx="2"/></svg> };
/** CoffeeRecs (2026-11-28, the v3 port): a cup on its saucer, steam above, in the same line style; Category in place of Shape. */
const COFFEE_HOME: HomeSite = { community: true, title: "Find your coffee gear", line: "Real opinions, votes, and comments on popular espresso machines, grinders and brewers.", one: "product", many: "coffee gear", groups: [["shape", "Category", ["Espresso machine", "Grinder", "Brewer", "Kettle", "Scale"]]],
  art: <svg className="tch-art" width="80" height="76" viewBox="0 0 80 76" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 34h44v12a20 20 0 0 1-20 20h-4a20 20 0 0 1-20-20z" fill="#fff"/><path d="M56 38h6a7 7 0 0 1 0 14h-7"/><path d="M6 70h64"/>
    <path d="M26 26c-3-4 3-7 0-12M36 26c-3-4 3-7 0-12M46 26c-3-4 3-7 0-12"/><path d="M66 8 l3 -5 M71 17 l6 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h16v5a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z"/><path d="M21 14h2a3 3 0 0 1 0 6h-2.5"/><path d="M10 9c-1-1.5 1-2.5 0-4M15 9c-1-1.5 1-2.5 0-4"/></svg> };
/** RunningRecs (2026-12-03, the community port): a running shoe in the same line style; Category and Drop (the drop band,
 *  lib/running-lines.ts) in place of Shape and Feel. A community site like PickleballRecs and SkinRecs, in their hero words. */
const RUNNING_HOME: HomeSite = { community: true, title: "The running community", line: "Real runner opinions, votes, and comments on the top running shoes.", one: "shoe", many: "running shoes",
  groups: [["shape", "Category", ["Daily trainer", "Max cushion", "Stability", "Tempo", "Racing", "Trail"]], ["feel", "Drop", ["Zero drop", "Low drop", "Mid drop", "High drop"]]],
  art: <svg className="tch-art" width="84" height="70" viewBox="0 0 84 70" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 50V28c0-6 5-9 10-6l9 6c6 4 12 6 19 7l14 3c7 2 12 6 12 12z" fill="#fff"/><path d="M6 50h68v5a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="#fff"/>
    <path d="M26 30l4 -4M33 34l4 -4M40 37l4 -4"/><path d="M74 14 l3 -5 M78 24 l5 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 20v-8c0-2 2-3 4-2l3 2c2 1.5 4 2 6 2.5l5 1c3 .8 5 2.5 5 4.5z"/><path d="M2 20h25v2a1.5 1.5 0 0 1-1.5 1.5h-22A1.5 1.5 0 0 1 2 22z"/></svg> };
/** KeyboardRecs (2026-12-03, the redesign port, a community site like DiscGolfRecs): a keyboard seen from above, a row of keys, in
 *  the same line style; Category and Layout (the catalogue's own layout column) in place of Shape and Feel. */
const KEYBOARD_HOME: HomeSite = { community: true, title: "Find your keyboard", line: "Real opinions, votes, and comments on popular keyboards, switches and keycaps.", one: "keyboard", many: "keyboards",
  groups: [["shape", "Category", ["Rapid trigger keyboard", "Mechanical keyboard", "Low-profile keyboard", "Keyboard kit", "Ergonomic keyboard", "Switches", "Keycaps"]],
    ["feel", "Layout", ["Full size (100%)", "96–98%", "TKL (80%)", "75%", "65%", "60%", "Split"]]],
  art: <svg className="tch-art" width="86" height="60" viewBox="0 0 86 60" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="14" width="72" height="38" rx="6" fill="#fff"/><path d="M14 24h6M26 24h6M38 24h6M50 24h6M62 24h4M14 33h6M26 33h6M38 33h6M50 33h12M24 42h32"/>
    <path d="M78 6 l3 -4 M82 14 l4 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="8" width="26" height="15" rx="2.5"/><path d="M6 13h2M11 13h2M16 13h2M21 13h3M6 18h2M10 18h11M23 18h1"/></svg> };
/** MonitorRecs (2026-12-03, the redesign port, a community site like KeyboardRecs): a monitor on its stand in the same line
 *  style; Category and Resolution (read from the catalogue's screen column) in place of Shape and Feel. */
const MONITOR_HOME: HomeSite = { community: true, title: "Find your monitor", line: "Real opinions, votes, and comments on popular gaming, work and creator monitors.", one: "monitor", many: "monitors",
  groups: [["shape", "Category", ["Gaming", "Ultrawide", "Productivity", "Mac & creator", "Portable"]],
    ["feel", "Resolution", ["Full HD (1080p)", "QHD (1440p)", "Ultrawide QHD", "Super ultrawide (32:9)", "4K UHD", "5K and above"]]],
  art: <svg className="tch-art" width="86" height="60" viewBox="0 0 86 60" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="6" y="6" width="68" height="38" rx="4" fill="#fff"/><path d="M14 14h22M14 21h14"/><path d="M40 44v8M28 54h24"/>
    <path d="M78 6 l3 -4 M82 14 l4 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="4" width="25" height="16" rx="2"/><path d="M15 20v5M10 25.5h10"/></svg> };
/** CameraRecs (2026-12-04, the redesign port, a community site like MonitorRecs): a camera in the same line style;
 *  Category and Sensor (read from the catalogue's sensor column) in place of Shape and Feel. */
const CAMERA_HOME: HomeSite = { community: true, title: "Find your camera", line: "Real opinions, votes, and comments on popular mirrorless, compact, vlogging and action cameras.", one: "camera", many: "cameras",
  groups: [["shape", "Category", ["Mirrorless", "Compact", "Vlogging", "Action & 360"]],
    ["feel", "Sensor", ["Medium format", "Full-frame", "APS-C", "Micro Four Thirds", "1-inch & 1.4-inch", "Smaller than 1-inch"]]],
  art: <svg className="tch-art" width="86" height="60" viewBox="0 0 86 60" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 18a4 4 0 0 1 4-4h10l5-7h22l5 7h12a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4Z" fill="#fff"/><circle cx="38" cy="33" r="11"/><circle cx="38" cy="33" r="5"/>
    <path d="M58 22h4M76 6 l3 -4 M80 14 l4 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10a2 2 0 0 1 2-2h4l2-3h8l2 3h4a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><circle cx="15" cy="16" r="4.5"/></svg> };
/** SleepRecs (2026-12-09, the redesign port, a community site like CoffeeRecs): a bed in the same line style (the site's
 *  bed mark, lib/niche/sleep.ts); Category only, as CoffeeRecs. */
const SLEEP_HOME: HomeSite = { community: true, title: "Find your sleep gear", line: "Real opinions, votes, and comments on popular mattresses, pillows, toppers, sheets and sleep gadgets.", one: "product", many: "sleep products",
  groups: [["shape", "Category", ["Mattress", "Mattress topper", "Pillow", "Sheets & bedding", "Weighted blanket", "Sleep accessory", "Bed cooling"]]],
  art: <svg className="tch-art" width="86" height="60" viewBox="0 0 86 60" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 12v40M8 36h66v16M74 36v-6a4 4 0 0 0-4-4H34v10" fill="#fff"/><rect x="14" y="26" width="16" height="10" rx="4" fill="#fff"/>
    <path d="M78 6 l3 -4 M82 14 l4 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7v17M3 18h24v6M27 18v-3a2 2 0 0 0-2-2H13v5"/><rect x="6" y="13" width="6" height="5" rx="2"/></svg> };
/** FragranceRecs (2026-12-10, the redesign port, a community site like SleepRecs): a perfume bottle in the same line style
 *  (the site's bottle mark, app/thread/live/site-mark.tsx); For only (Men, Women, Unisex). */
const FRAGRANCE_HOME: HomeSite = { community: true, title: "Find your fragrance", line: "Real opinions, votes, and comments on popular perfumes and colognes.", one: "fragrance", many: "fragrances",
  groups: [["shape", "For", ["Men", "Women", "Unisex"]]],
  art: <svg className="tch-art" width="86" height="60" viewBox="0 0 86 60" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="24" y="22" width="36" height="32" rx="7" fill="#fff"/><path d="M36 22v-6h12v6"/><rect x="33" y="5" width="18" height="11" rx="2" fill="#fff"/>
    <path d="M32 34h20M70 8 l3 -4 M74 16 l4 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="12" width="16" height="14" rx="3"/><path d="M12 12V9h6v3"/><rect x="10.5" y="3.5" width="9" height="5.5" rx="1"/></svg> };
/** ClimbingRecs (2026-12-09, the redesign port, onto the creators home with v4): a carabiner in the same line style;
 *  Category and Type (shoe closure, rope rating, belay device type) in place of Shape and Feel. */
const CLIMBING_HOME: HomeSite = { community: true, title: "Find your climbing gear", line: "Real opinions, votes, and comments on popular climbing shoes, harnesses, belay devices and crash pads.", one: "product", many: "products",
  groups: [["shape", "Category", ["Climbing shoe", "Harness", "Belay device", "Rope", "Chalk bag", "Crash pad"]],
    ["feel", "Type", ["Velcro / strap", "Lace", "Slipper", "Single", "Half or twin", "Assisted braking", "Tube & figure 8"]]],
  art: <svg className="tch-art" width="70" height="80" viewBox="0 0 70 80" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 10c8-6 22-4 26 6l8 36c2 12-6 22-18 22s-20-8-20-20L14 22c-1-5 3-9 8-12Z" fill="#fff"/><path d="M18 24l14-6M34 18v10"/><path d="M58 6 l4 -4 M63 15 l6 -2"/></svg>,
  rowIcon: <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4c4-2 9-1 10 3l3 13c1 5-2 8-7 8s-8-3-8-7L6 9c0-2 2-4 4-5Z"/><path d="M8 10l6-3"/></svg> };
const HOME_SITES: Record<string, HomeSite> = { climbing: CLIMBING_HOME, pickleball: PICKLEBALL_HOME, padel: PADEL_HOME, laptop: LAPTOP_HOME, skin: SKIN_HOME, coffee: COFFEE_HOME, audio: AUDIO_HOME, discgolf: DISCGOLF_HOME, simracing: SIMRACING_HOME, tennis: TENNIS_HOME, running: RUNNING_HOME, keyboard: KEYBOARD_HOME, monitor: MONITOR_HOME, camera: CAMERA_HOME, sleep: SLEEP_HOME, fragrance: FRAGRANCE_HOME };
const HS = HOME_SITES[niche.id] ?? PICKLEBALL_HOME;

/** One row's extra data from the server: its praise pill, where it links, its lowest price (lib/thread/creator-home.ts). The
 *  bar and counts are the row's own site votes (owner 2026-11-22). */
import type { RowExtra as HomeExtra } from "../../../lib/thread/creator-home";
export type { HomeExtra };

export function CreatorsHomeTop({ rows, extra, curated, added, total, brands, after, side, before, said = 0, laptop, skin, coffee, audio, running, keyboard, monitor, camera, sleep, fragrance, climbing }: {
  rows: ThreadRow[]; extra: Record<string, HomeExtra>; curated: string[]; added: Record<string, string>;
  /** "247 reviews summarised". */ total: string; brands: string[]; after: ReactNode; side: ReactNode;
  /** v4 (owner mock "PickleballRecs Home v4", 2026-12-05): Top picks between the quick match and the list. */ before?: ReactNode;
  /** v4: the player opinions and votes behind the page, for the hero's stat line. */ said?: number;
  /** LaptopRecs: its quick match inputs (live/laptop-match.tsx); the bar is its own. */ laptop?: LaptopWire[];
  /** SkinRecs: its quick match inputs (live/skin-match.tsx, My skin · I want to · Sensitive skin). */ skin?: SkinWire[];
  /** CoffeeRecs: its quick match inputs (live/coffee-match.tsx, I make · I want · Quiet). */ coffee?: CoffeeWire[];
  /** AudioRecs: its quick match inputs (live/audio-match.tsx, I use them for · I want · Noise cancelling). */ audio?: AudioWire[];
  /** RunningRecs: its quick match inputs (live/running-match.tsx, I run · On · Feel · Stable). */ running?: RunningWire[];
  /** KeyboardRecs: its quick match inputs (live/keyboard-match.tsx, I use it for · Size · Wireless). */ keyboard?: KeyboardWire[];
  /** MonitorRecs: its quick match inputs (live/monitor-match.tsx, I use it for · Size · High refresh). */ monitor?: MonitorWire[];
  /** CameraRecs: its quick match inputs (live/camera-match.tsx, I shoot · Sensor · Swap lenses). */ camera?: CameraWire[];
  /** SleepRecs: its quick match inputs (live/sleep-match.tsx, I sleep on my · I want · Shared bed). */ sleep?: SleepWire[];
  /** FragranceRecs: its quick match inputs (live/fragrance-match.tsx, I wear it for · Season · Lasts all day). */ fragrance?: FragranceWire[];
  /** ClimbingRecs: its quick match inputs (live/climbing-match.tsx, I climb · Level · Comfort first). */ climbing?: ClimbingWire[];
}) {
  const laptopMatch = useLaptopListMatch(laptop), skinMatch = useSkinListMatch(skin), coffeeMatch = useCoffeeListMatch(coffee), audioMatch = useAudioListMatch(audio), runningMatch = useRunningListMatch(running), keyboardMatch = useKeyboardListMatch(keyboard), monitorMatch = useMonitorListMatch(monitor), cameraMatch = useCameraListMatch(camera), sleepMatch = useSleepListMatch(sleep), fragranceMatch = useFragranceListMatch(fragrance), climbingMatch = useClimbingListMatch(climbing), match = laptopMatch ?? skinMatch ?? coffeeMatch ?? audioMatch ?? runningMatch ?? keyboardMatch ?? monitorMatch ?? cameraMatch ?? sleepMatch ?? fragranceMatch ?? climbingMatch;
  const l = useRacketList({ rows, curated, added, home: true, match }), { list, pcts, mine, picks, setPicks, f, toggle, chips, clearAll, pool, pass, test } = l;
  // A site's own match has no arm box (the padel-style picks are not shown there).
  const arm = !match && picks.arm;
  // v4 on mobile: the quick match folds behind one low-key button (owner 2026-12-04).
  const [qmOpen, setQmOpen] = useState(false);
  const [ft, setFt] = useState(false), [count, setCount] = useState(FIRST), [sortOpen, setSortOpen] = useState(false), [moreBrands, setMoreBrands] = useState(false);
  // The list grows 10 at a time (owner 2026-11-23), then "Show fewer" folds it back to the first six.
  const shown = list.slice(0, count), left = list.length - shown.length;
  const groups = useMemo(() => ([...HS.groups, ["brand", "Brand", brands]] as [Key, string, string[]][]).map(([k, title, vals]) => {
    const opts = vals.map(v => ({ v, n: pool.filter(r => pass(r, k) && test(r, k, v)).length, on: !!f[k]?.includes(v) })).filter(o => k !== "shape" || o.n > 0 || o.on);
    return { k, title, opts: k === "brand" && !moreBrands ? opts.filter((o, i) => i < TOP_BRANDS || o.on) : opts, more: k === "brand" && opts.length > TOP_BRANDS ? opts.length - TOP_BRANDS : 0 };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [pool, f, brands, moreBrands]);
  // The list title says what it holds once filters or a quick match are on (owner 2026-11-23): "Top Widebody, Medium paddles (8)".
  // With nothing picked, the community home says whose list it is (owner 2026-12-03): "Top voted paddles".
  const listTitle = chips.length ? `Top ${chips.map(c => c.v).join(", ")} ${HS.many}` : mine || arm ? "Your best matches" : HS.community ? `Top voted ${HS.many}` : `Top ${HS.many} right now`;
  const sortLabel = l.sorts.find(([k]) => k === l.sort)?.[1] ?? l.sorts[0][1];
  return <>
    <section className="tch-hero">
      {V4 ? <div className="v4h-top">
        <div className="v4h-hd">
          {/* SkinRecs (owner mock "SkinRecs Home", 2026-12-05): its own words, skin first. */}
          {/* CoffeeRecs (owner 2026-12-05): the same non-sport hero, in coffee words. */}
          {skin ? <h1>{"Find what works for "}<span className="mk">skin like yours</span></h1> : coffee ? <h1>{"Find coffee gear for "}<span className="mk">the way you brew</span></h1> : sleep ? <h1>{"Find sleep gear for "}<span className="mk">the way you sleep</span></h1> : fragrance ? <h1>{"Find a fragrance for "}<span className="mk">the way you wear it</span></h1> : audio ? <h1>{"Find headphones for "}<span className="mk">the way you listen</span></h1> : camera ? <h1>{"Find a camera for "}<span className="mk">the way you shoot</span></h1> : niche.id === "monitor" ? <h1>{"Find a monitor for "}<span className="mk">the way you use it</span></h1> : keyboard ? <h1>{"Find a keyboard for "}<span className="mk">the way you type</span></h1> : niche.id === "laptop" ? <h1>{"Find a laptop for "}<span className="mk">the way you work</span></h1> : <h1>{niche.id === "simracing" ? `Find sim racing gear that ${W.people} ` : `Find a ${HS.one} that ${W.people} `}<span className="mk">actually love</span></h1>}
          <span className="v4h-line">{skin ? "Real experiences from people with your skin type, summed up per product. No brand pays for a spot." : coffee ? "Real experiences from home baristas, summed up per machine, grinder and brewer. No brand pays for a spot." : sleep ? "Real experiences from sleepers, summed up per mattress, pillow and sleep gadget. No brand pays for a spot." : fragrance ? "Real experiences from wearers, summed up per perfume and cologne. No brand pays for a spot." : audio ? "Real experiences from listeners, summed up per pair of headphones, IEMs and earbuds. No brand pays for a spot." : camera ? "Real experiences from photographers and videographers, summed up per camera. No brand pays for a spot." : niche.id === "monitor" ? "Real experiences from gamers, creators and desk workers, summed up per monitor. No brand pays for a spot." : keyboard ? "Real experiences from gamers and typists, summed up per keyboard, switch and keycap set. No brand pays for a spot." : niche.id === "laptop" ? "Real experiences from people who use them, summed up per laptop. No brand pays for a spot." : `Real opinions and votes from ${W.people}, summed up per ${HS.one}. No brand pays for a spot.`}</span>
          <div className="v4h-stats">{said > 0 && <span><strong>{said.toLocaleString("en-US")}</strong>{` ${W.person} opinions and votes`}</span>}
            {total && <span><strong>{total.split(" ")[0]}</strong>{` ${total.split(" ").slice(1).join(" ")}`}</span>}</div>
        </div>
        <RacketSearch thread id="hero-search" shortcut={false} className="v4h-search th-ac" button="Search"
          placeholder={`Search ${rows.length >= 100 ? `${Math.floor(rows.length / 100) * 100}+` : rows.length} ${HS.many}`}/>
      </div>
      : <div className="tch-hero-top">
        <div className="tch-hero-l">
          {HS.art}
          <div className="tch-hero-t">
            <h1>{HS.title}{!HS.community && <svg width="26" height="28" viewBox="0 0 30 30" fill="none" stroke="oklch(0.92 0.17 105)" strokeWidth="4" strokeLinecap="round" aria-hidden="true"><path d="M6 14 L12 4 M12 20 L24 13 M14 27 L27 26"/></svg>}</h1>
            <span>{HS.line ?? "Reviews from YouTube, blogs and Reddit, read and summed up so you don't have to."}</span>
          </div>
        </div>
        {total && <span className="tch-count"><i aria-hidden="true"/>{total}</span>}
      </div>}
      {match?.bar ? match.bar({ ft, setFt, home: true, after: <span className="tch-sticker" aria-hidden="true"><svg width="58" height="26" viewBox="0 0 58 26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M55 20C44 24 30 23 20 16 15 12.5 11 10 5 10"/><path d="M11 4.5L4.5 10l6.5 5"/></svg>
          <span>{mine ? "your match" : "quick match"}</span></span> })
      : <>{V4 && <button type="button" className="tch-qm-open" aria-expanded={qmOpen} onClick={() => setQmOpen(!qmOpen)}>
        <span>{mine || picks.arm ? `Your match: ${[picks.level && LEVEL_WORD[picks.level], picks.style && STYLES.find(([v]) => v === picks.style)?.[1], picks.arm && ARM].filter(Boolean).join(" · ")}` : "Find your match"}</span>
        <small aria-hidden="true">{qmOpen ? "▴" : "▾"}</small></button>}
      <div className={`tch-qm${V4 && !qmOpen ? " tch-qm-shut" : ""}`} role="group" aria-label="Quick match">
        <span className="tch-qm-l">{"I'm"}</span>
        {LEVEL_OPTS.map(v => <button key={v} type="button" className="tch-chip" aria-pressed={picks.level === v} onClick={() => setPicks({ level: picks.level === v ? null : v })}>{V4 ? null : LEVEL_ICON[v]}{LEVEL_WORD[v]}</button>)}
        <span className="tch-qm-sep" aria-hidden="true"/>
        <span className="tch-qm-l">I want</span>
        {STYLES.map(([v, t]) => <button key={v} type="button" className="tch-chip" aria-pressed={picks.style === v} onClick={() => setPicks({ style: picks.style === v ? null : v })}>{t}</button>)}
        {HOME_BUDGETS.map(([k, w]) => <button key={k} type="button" className="tch-chip" aria-pressed={picks.budget === k} onClick={() => setPicks({ budget: picks.budget === k ? null : k })}>{w}</button>)}
        <button type="button" className="tch-arm" aria-pressed={picks.arm} onClick={() => setPicks({ arm: !picks.arm })}><span aria-hidden="true">{picks.arm ? "✓" : ""}</span>{ARM}</button>
        <span className="tch-sticker" aria-hidden="true"><svg width="58" height="26" viewBox="0 0 58 26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M55 20C44 24 30 23 20 16 15 12.5 11 10 5 10"/><path d="M11 4.5L4.5 10l6.5 5"/></svg>
          <span>{mine ? "your match" : "quick match"}</span></span>
        {(mine || picks.arm) && <button type="button" className="tch-reset" onClick={() => setPicks({ level: null, style: null, arm: false, ...(HOME_BUDGETS.length ? { budget: null } : {}) })}>Reset</button>}
        <button type="button" className="tch-ft" aria-expanded={ft} onClick={() => setFt(!ft)}>{V4 ? <u>Fine-tune</u> : <>Not sure yet? <u>fine-tune</u> {ft ? "▴" : "▾"}</>}</button>
      </div></>}
      {ft && <div className="tch-panel"><strong>Only show:</strong>
        {groups.map(g => <div key={g.k} className="tch-fg"><span className="tch-fg-h">{g.title}</span>
          {g.opts.map(o => <button key={o.v} type="button" className="tch-fchip" aria-pressed={o.on} style={{ opacity: o.n || o.on ? 1 : 0.4 }} onClick={() => toggle(g.k, o.v)}>{o.v}<small>{o.n}</small></button>)}
          {g.more > 0 && <button type="button" className="tch-ul" onClick={() => setMoreBrands(x => !x)}>{moreBrands ? "Show fewer" : `+ ${g.more} more`}</button>}</div>)}
      </div>}
      {chips.length > 0 && <div className="tch-fchips">{chips.map(c => <button key={`${c.k}:${c.v}`} type="button" onClick={() => toggle(c.k, c.v)}>{c.v}<span aria-hidden="true">×</span></button>)}
        <button type="button" className="tch-ul" onClick={clearAll}>Clear all</button></div>}
    </section>
    {before}

    <div className="tch-cols">
      <div className="tch-main">
        <section className="tch-card tch-top">
          <div className="tch-top-h">
            <h2>{HS.rowIcon}{listTitle}{(chips.length > 0 || mine || arm) && <small className="tch-top-n">{` (${list.length})`}</small>}</h2>
            <span className="tch-sort"><span>Sort:</span>
              <button type="button" aria-haspopup="listbox" aria-expanded={sortOpen} onClick={() => setSortOpen(o => !o)}>{sortLabel}<small aria-hidden="true">▼</small></button>
              {sortOpen && <span className="tch-sort-m" role="listbox" aria-label={`Sort ${HS.many}`}>{l.sorts.filter(([k]) => k !== "match" || pcts).map(([k, t]) =>
                <button key={k} type="button" role="option" aria-selected={l.sort === k} onClick={() => { l.setSort(k); setSortOpen(false); }}>{t}<span>{l.sort === k ? "✓" : ""}</span></button>)}</span>}
            </span>
          </div>
          {shown.map((r, i) => { const x = extra[r.id], m = pcts?.get(r.id) ?? null, t = r.pos + r.mix + r.neg;
            return <div key={r.id} className="tch-row">
              <span className="tch-rank">{V4 ? `${i + 1}` : `#${i + 1}`}</span>
              <a className="tch-ph" href={th(x?.href ?? r.href)} tabIndex={-1} aria-hidden="true">{r.pic ? <img src={r.pic} alt="" loading="lazy"/> : <span className="tch-noimg"/>}</a>
              <div className="tch-txt">
                <span className="tch-name"><a href={th(x?.href ?? r.href)}>{named(r)}</a>{oneShape(r.shape) && <span className="tch-type">{oneShape(r.shape)}</span>}</span>
                {r.line && <span className="tch-desc">{r.line}</span>}
                {x?.pill && (HS.community ? <span className="tch-vote"><span aria-hidden="true"/>{x.pill}</span> : <span className="tch-pill">{x.pill}</span>)}
              </div>
              <div className="tch-stat">
                {mine && m != null ? <span className={`tch-match ${m >= 85 ? "g" : m >= 70 ? "y" : ""}`}>{`${m}% your match`}</span>
                  : V4 ? <span className="v4h-n"><span className="tch-n">{`${t} ${t === 1 ? "opinion" : "opinions"}`}</span><a href={th(x?.href ?? r.href)}>{`${HS.one[0]!.toUpperCase()}${HS.one.slice(1)} page`}</a></span>
                  : <span className="tch-n">{opinionsLabel(t, W.person)}</span>}
                <span className="tch-bar" aria-hidden="true"><i className="p" style={{ flex: r.pos }}/><i className="m" style={{ flex: r.mix }}/><i className="n" style={{ flex: r.neg }}/></span>
                <span className="tch-counts">{countsLine(siteSentiment(r))}</span>
                {V4 ? x?.price ? <span className="v4h-buy">{x.price.usd != null ? <strong>{`$${Number.isInteger(x.price.usd) ? x.price.usd : x.price.usd.toFixed(2)}`}</strong> : <span/>}
                  <a href={x.price.url} target="_blank" rel={x.price.rel}>{x.price.amazon ? "Amazon" : "Check price"}<span aria-hidden="true">↗</span></a></span> : null
                  : <RowLinks href={r.href} x={x} {...(HS.community ? { label: `${HS.one[0]!.toUpperCase()}${HS.one.slice(1)} page ›`, price: false } : {})}/>}
              </div>
            </div>; })}
          {list.length === 0 && <div className="tch-none">{`No ${HS.many} match. `}<button type="button" onClick={clearAll}>Clear all</button></div>}
          {list.length > FIRST && <div className="tch-more"><button type="button" onClick={() => setCount(c => left > 0 ? c + STEP : FIRST)}>{left > 0 ? `Show ${Math.min(STEP, left)} more ${Math.min(STEP, left) === 1 ? HS.one : HS.many}` : "Show fewer"}</button></div>}
        </section>
        {after}
      </div>
      {side}
    </div>
  </>;
}
