// The "Thread" redesign (owner 2026-11-19, Claude Design handoff thread-redesign-v1): a quiet, community-first PadelRecs.
// Padel only. proxy.ts serves each address from its Thread page (app/thread/…) by default (THREAD_DEFAULT); ?look=classic
// keeps the previous pages reachable for a few weeks. The two looks have different URLs, so the CDN never mixes them.
// Pure apart from the running site's id and catalogue path: proxy.ts and the pages share it.
// PickleballRecs (plans/PICKLEBALL-THREAD-PLAN.md) runs the same pages, previewed with ?look=thread until its flag is on.
import { niche, catalogPath } from "../niche";

import { threadDefaultFor, ELBOW_SLUG, forumSite, storiesSite, v3Site, questionsSite, creatorPlainSite, reviewerPagesOn, v4Site } from "./sites";
export { THREAD_DEFAULTS, threadDefaultFor, threadSite, THREAD_MOVED, ELBOW_SLUG } from "./sites";
/** The running site's flag. */
export const THREAD_DEFAULT = threadDefaultFor(niche.id);
/** The query value that opens the Thread look (still accepted when Thread is the default). */
export const THREAD_LOOK = "thread";
/** The query value that shows the current live (pre-Thread) pages while Thread is the default. */
export const CLASSIC_LOOK = "classic";

/** StackRecs' Thread pages (app/thread/stack/…): the home, the tool catalogue and pages, the rankings and the score page.
 *  Other addresses (add a review, contact, compare) keep the shared live pages. */
export function stackPath(pathname: string, catalog = "/tools"): string | null {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (p === "/") return "/thread/stack";
  if (p === catalog) return "/thread/stack/tools";
  if (p.startsWith(`${catalog}/`) && /^[a-z0-9-]+$/.test(p.slice(catalog.length + 1))) return `/thread/stack/tools/${p.slice(catalog.length + 1)}`;
  if (p === "/rankings") return "/thread/stack/rankings";
  const ranking = /^\/rankings\/([a-z0-9-]+)$/.exec(p);
  if (ranking) return `/thread/stack/rankings/${ranking[1]}`;
  if (p === "/how-we-make-these" || p === "/about") return "/thread/stack/score";
  return null;
}

/** The rankings a guide lists, by guide, picked from the shown lists by exact slug (a partial match broke when the elbow
 *  ranking moved, #524). "beginner" is picked by the caller (the engine's own beginner picks). Pure, for tests. */
export function guideListPicks<R>(key: string, slugIds: (slug: string) => string[] | undefined, row: (id: string) => R | undefined): { title?: string; rows: R[] }[] | null {
  const top = (slug: string, n: number) => (slugIds(slug) ?? []).slice(0, n).map(row).filter((x): x is R => !!x);
  if (key === "elbow") return [{ rows: top(ELBOW_SLUG, 4) }];
  if (key === "side") return [{ title: "Right side", rows: top("best-control-padel-rackets", 3) }, { title: "Left side", rows: top("best-power-padel-rackets", 3) }];
  return null;
}

/** The five guides: key → live-style address (the product guide keeps /guide, the others are new under /guides). The keys
 *  are the same on every site ("racket" is the product guide, "side" padel's court side and pickleball's doubles or singles). */
export type GuideKey = "racket" | "beginner" | "shape" | "side" | "elbow";
const PADEL_GUIDES: Record<GuideKey, string> = {
  racket: "/guide",
  beginner: "/guides/beginner-tips",
  shape: "/guides/racket-shapes",
  side: "/guides/court-side",
  elbow: "/guides/tennis-elbow",
};
const PICKLEBALL_GUIDES: Record<GuideKey, string> = {
  racket: "/guide",
  beginner: "/guides/beginner-tips",
  shape: "/guides/paddle-shapes",
  side: "/guides/doubles-or-singles",
  elbow: "/guides/tennis-elbow",
};
/** SkinRecs (its handoff mock): choosing products, a beginner routine, textures, routine order and sensitive skin, in the
 *  same five slots ("shape" = textures, "side" = routine order, "elbow" = sensitive skin). */
const SKIN_GUIDES: Record<GuideKey, string> = {
  racket: "/guide",
  beginner: "/guides/beginner-routine",
  shape: "/guides/cream-vs-lotion-vs-gel",
  side: "/guides/morning-or-night",
  elbow: "/guides/sensitive-skin",
};
/** DiscGolfRecs (its handoff mock): choosing a disc, beginner tips, disc types, throwing and a sore arm, in the same slots
 *  ("shape" = disc types, "side" = backhand or forehand, "elbow" = a sore arm). */
const DISCGOLF_GUIDES: Record<GuideKey, string> = {
  racket: "/guide",
  beginner: "/guides/beginner-tips",
  shape: "/guides/disc-types",
  side: "/guides/backhand-or-forehand",
  elbow: "/guides/slow-arm-speed",
};
/** AudioRecs (its handoff mock): choosing headphones, listening tips, open or closed-back, earbuds or over-ear and noise
 *  cancelling ("shape" = open or closed-back, "side" = earbuds or over-ear, "elbow" = noise cancelling). */
const AUDIO_GUIDES: Record<GuideKey, string> = {
  racket: "/guide",
  beginner: "/guides/listening-tips",
  shape: "/guides/open-or-closed-back",
  side: "/guides/earbuds-or-over-ear",
  elbow: "/guides/noise-cancelling",
};
/** SimRacingRecs (its handoff mock): choosing a first setup, beginner tips, drive types, load cell pedals and desk or rig, in
 *  the same slots ("shape" = drive types, "side" = pedals, "elbow" = desk or rig). */
const SIMRACING_GUIDES: Record<GuideKey, string> = {
  racket: "/guide",
  beginner: "/guides/beginner-tips",
  shape: "/guides/direct-drive-belt-or-gear",
  side: "/guides/load-cell-pedals",
  elbow: "/guides/desk-or-rig",
};
/** TennisRecs: choosing a racket, beginner tips, head size, string pattern and tennis elbow ("shape" = head size, "side" =
 *  string pattern). */
const TENNIS_GUIDES: Record<GuideKey, string> = {
  racket: "/guide",
  beginner: "/guides/beginner-tips",
  shape: "/guides/head-size",
  side: "/guides/string-patterns",
  elbow: "/guides/tennis-elbow",
};
/** LaptopRecs: choosing a laptop, buying mistakes, laptop types, Mac, Windows or Chromebook and battery life ("shape" = the
 *  types, "side" = the operating system, "elbow" = battery life). */
const LAPTOP_GUIDES: Record<GuideKey, string> = {
  racket: "/guide",
  beginner: "/guides/buying-tips",
  shape: "/guides/laptop-types",
  side: "/guides/mac-windows-or-chromebook",
  elbow: "/guides/battery-life",
};
/** CoffeeRecs (2026-11-28): no Thread guides yet, so every slot is its live "Coffee gear, decoded" page (lib/niche/coffee-guide.ts),
 *  which keeps its own page (THREAD_GUIDES_OFF). */
const COFFEE_GUIDES: Record<GuideKey, string> = { racket: "/guide", beginner: "/guide", shape: "/guide", side: "/guide", elbow: "/guide" };
/** Sites whose guide addresses stay on the live pages (no Thread guide copy yet). */
/** RunningRecs (2026-12-03): the same, every slot is its live /guide page (lib/niche/running.ts guide). */
const RUNNING_GUIDES: Record<GuideKey, string> = { racket: "/guide", beginner: "/guide", shape: "/guide", side: "/guide", elbow: "/guide" };
/** KeyboardRecs (2026-12-03): no guide page at all yet (no niche.guide), so guidesOn leaves its guide links out. */
const KEYBOARD_GUIDES: Record<GuideKey, string> = { racket: "/guide", beginner: "/guide", shape: "/guide", side: "/guide", elbow: "/guide" };
/** MonitorRecs (2026-12-03): no guide page either (no niche.guide). */
/** CameraRecs (2026-12-04) and ClimbingRecs (2026-12-09): the same. */
const THREAD_GUIDES_OFF = new Set(["coffee", "running", "keyboard", "monitor", "camera", "sleep", "fragrance", "climbing"]);
export const guidePathsFor = (nicheId: string): Record<GuideKey, string> => nicheId === "coffee" ? COFFEE_GUIDES : nicheId === "running" ? RUNNING_GUIDES : nicheId === "keyboard" || nicheId === "monitor" || nicheId === "camera" || nicheId === "sleep" || nicheId === "fragrance" || nicheId === "climbing" ? KEYBOARD_GUIDES : nicheId === "laptop" ? LAPTOP_GUIDES : nicheId === "pickleball" ? PICKLEBALL_GUIDES : nicheId === "skin" ? SKIN_GUIDES
  : nicheId === "discgolf" ? DISCGOLF_GUIDES : nicheId === "audio" ? AUDIO_GUIDES : nicheId === "simracing" ? SIMRACING_GUIDES : nicheId === "tennis" ? TENNIS_GUIDES : PADEL_GUIDES;
/** The running site's guide addresses. */
export const GUIDE_PATHS = guidePathsFor(niche.id);
export const GUIDE_KEYS = Object.keys(PADEL_GUIDES) as GuideKey[];
/** Whether the site has any guide page to link: its Thread guides, or else its live /guide (niche.guide). RunningRecs has
 *  neither yet (2026-12-03), so its header and ranking pages leave the guide links out rather than link a missing page. */
export const guidesOn = (nicheId = niche.id) => !THREAD_GUIDES_OFF.has(nicheId) || (nicheId === niche.id && !!niche.guide);
export const guideKeyOf = (path: string, nicheId = niche.id): GuideKey | null => THREAD_GUIDES_OFF.has(nicheId) ? null : GUIDE_KEYS.find(k => guidePathsFor(nicheId)[k] === path) ?? null;

/** The sites whose add-review page is the design-v2 form, which has a Thread page (StackRecs keeps its own full form). */
export const ADD_REVIEW_SITES = new Set(["padel", "pickleball", "skin", "discgolf", "simracing", "tennis", "laptop", "coffee", "running", "keyboard", "monitor", "camera", "sleep", "fragrance", "climbing"]);
/** The Thread page an address shows with ?look=thread, or null when the Thread look has no page for it (compare and
 *  add-review keep their live page). `catalog` is the niche's catalogue path ("/rackets" on padel, "/paddles" on pickleball). */
export function threadPath(pathname: string, catalog = catalogPath, nicheId = niche.id): string | null {
  if (nicheId === "stackrecs") return stackPath(pathname, catalog);
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (p === "/") return "/thread";
  if (p === catalog) return "/thread/rackets";
  // KeyboardRecs (2026-12-03): its old product addresses (/products/<slug>) keep the live 301 to /<type>/<slug>.
  // CameraRecs (2026-12-04) the same: /cameras/<slug> keeps its 301.
  if ((nicheId === "keyboard" || nicheId === "camera" || nicheId === "sleep") && nicheId === niche.id && niche.categoryPaths && p.startsWith(`${catalog}/`)) return null;
  if (p.startsWith(`${catalog}/`) && /^[a-z0-9-]+$/.test(p.slice(catalog.length + 1))) return `/thread/rackets/${p.slice(catalog.length + 1)}`;
  if (p === "/rankings") return "/thread/rankings";
  const ranking = /^\/rankings\/([a-z0-9-]+)$/.exec(p);
  if (ranking) return `/thread/rankings/${ranking[1]}`;
  // PadelRecs Guides v3 (owner design 2026-11-21): an index of the guides, padel only.
  if (nicheId === "padel" && p === "/guides") return "/thread/guides";
  // PadelRecs Search v3 (owner design 2026-11-21): rackets, discussions and stories, padel only.
  if (nicheId === "padel" && p === "/search") return "/thread/search";
  // PadelRecs "Questions from the community" (owner OK 2026-11-21): every racket page's questions, padel only.
  if (questionsSite(nicheId) && p === "/questions") return "/thread/questions";
  const guide = guideKeyOf(p, nicheId);
  if (guide) return `/thread/guides/${guide}`;
  if (p === "/about") return "/thread/about";
  if (p === "/how-we-make-these") return "/thread/score";
  // PadelRecs v3 (owner handoff 2026-11-21): "How rankings work", a Thread-only page.
  if (p === "/how-rankings-work" && v3Site(nicheId)) return "/thread/how-rankings";
  if (p === "/affiliate-disclosure") return "/thread/affiliate";
  if (p === "/contact") return "/thread/contact";
  // The design-v2 form in the Thread look (owner 2026-11-20); proxy.ts keeps its query and leaves ?classic=1 on the live form.
  if (p === "/add-review" && ADD_REVIEW_SITES.has(nicheId)) return "/thread/add-review";
  if (p === "/privacy") return "/thread/privacy";
  // Member stories (PadelRecs pilot, owner 2026-11-20): the list, the composer and one page per story, Thread only.
  if (storiesSite(nicheId)) {
    if (p === "/stories") return "/thread/stories";
    const story = /^\/stories\/([a-z0-9-]{1,80})(\/edit)?$/.exec(p);
    if (story) return `/thread/stories/${story[1]}${story[2] ?? ""}`;
  }
  // Creator (reviewer) pages (lib/thread/sites.ts REVIEWER_PAGES): the index and one page per creator. The Thread route is
  // /thread/reviewers, since /thread/creators is the product creator page.
  if (reviewerPagesOn(nicheId)) {
    if (p === "/creators") return "/thread/reviewers";
    const who = /^\/creators\/([a-z0-9-]{1,80})$/.exec(p);
    if (who) return `/thread/reviewers/${who[1]}`;
  }
  // The community (owner mocks 2026-12-01; PickleballRecs, SkinRecs since 2026-12-03): lib/thread/sites.ts FORUM_SITES.
  // Public address /discussions since 2026-12-03 (owner); the old /forum addresses answer with a 301 (forumMove below).
  if (forumSite(nicheId)) {
    if (p === "/discussions") return "/thread/forum";
    const member = /^\/discussions\/members\/([a-z0-9-]{1,60})$/.exec(p);
    if (member) return `/thread/forum/members/${member[1]}`;
    const thread = /^\/discussions\/([a-z0-9-]{1,100})$/.exec(p);
    if (thread) return `/thread/forum/${thread[1]}`;
  }
  if (p === "/brands") return "/thread/brands";
  const brand = /^\/brands\/([a-z0-9-]+)$/.exec(p);
  if (brand) return `/thread/brands/${brand[1]}`;
  // DiscGolfRecs: each type page (/putters) is a catalogue of its own; its discs stay under /discs.
  // RunningRecs the same (/daily-trainers, /trail): its shoes stay under /shoes (2026-12-03). MonitorRecs too on v4
  // (/gaming-monitors; monitors stay under /monitors, 2026-12-09). FragranceRecs the same (/mens-fragrances; fragrances stay
  // under /fragrances, 2026-12-10).
  if ((nicheId === "discgolf" || nicheId === "running" || (nicheId === "monitor" && v4Site(nicheId)) || nicheId === "fragrance") && nicheId === niche.id && (niche.typePages ?? []).some(t => t.slug === p.slice(1))) return `/thread/types${p}`;
  // SkinRecs, AudioRecs, SimRacingRecs and LaptopRecs: products live under their type page (/moisturizers/<slug>,
  // /headphones/<slug>, /wheelbases/<slug>, /gaming-laptops/<slug>), and each type page is a catalogue of its own.
  // CoffeeRecs too (/espresso-machines/<slug>, /grinders/<slug>, 2026-11-28).
  if ((nicheId === "skin" || nicheId === "audio" || nicheId === "simracing" || nicheId === "laptop" || nicheId === "coffee" || nicheId === "keyboard" || nicheId === "camera" || nicheId === "sleep" || nicheId === "climbing") && nicheId === niche.id && niche.categoryPaths) {
    const [, type, slug, extra] = p.split("/");
    if (type && !extra && (niche.typePages ?? []).some(t => t.slug === type) && (!slug || /^[a-z0-9-]+$/.test(slug))) return slug ? `/thread/rackets/${slug}` : `/thread/types/${type}`;
  }
  return null;
}

/** A Thread link. While Thread is the default it is the plain address; in preview mode it carries ?look=thread (kept ahead
 *  of any #hash) so the next page is a Thread page too. Unpreviewed addresses and outside links are left as they are. */
export function th(href: string, catalog = catalogPath, preview = !THREAD_DEFAULT): string {
  // Creator pages on a non-Thread site (lib/thread/sites.ts CREATOR_PLAIN_SITES) sit on its own addresses: plain links there.
  if (!preview || creatorPlainSite(niche.id)) return href;
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const [rest, hash = ""] = href.split("#", 2);
  const [path, query = ""] = rest.split("?", 2);
  if (!threadPath(path, catalog)) return href;
  const q = new URLSearchParams(query); q.set("look", THREAD_LOOK);
  return `${path}?${q.toString()}${hash ? `#${hash}` : ""}`;
}

/** The community moved from /forum to /discussions (owner 2026-12-03): the old address of a page on a community site, mapped
 *  to its new one (the query kept by the caller), or null. Covers the hub, posts, /forum/new and member pages. */
export function forumMove(p: string, nicheId: string): string | null {
  if (!forumSite(nicheId)) return null;
  if (p === "/forum" || p === "/forum/") return "/discussions";
  // PadelRecs' member stories became its discussions (owner 2026-12-05; the forum reads the same stories table, same slugs).
  if (nicheId === "padel") { const st = /^\/stories(?:\/([a-z0-9-]{1,100}))?(?:\/edit)?\/?$/.exec(p); if (st) return st[1] ? `/discussions/${st[1]}` : "/discussions"; }
  const m = /^\/forum(\/[a-z0-9-]{1,100}(?:\/[a-z0-9-]{1,60})?)\/?$/.exec(p);
  return m ? `/discussions${m[1]}` : null;
}
