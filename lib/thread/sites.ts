// Which sites run the Thread look, their go-live flags and the Thread addresses that moved. No imports, so next.config.ts can
// load it (lib/niche resolves through the "@/lib/niche/selected" alias, which the config loader doesn't know). lib/thread/look.ts
// re-exports all of it for the pages and proxy.ts.

/** THE go-live flags, per site (owner 2026-11-19): true = Thread is the default look on the normal addresses and
 *  ?look=classic shows the current live pages; false = the live pages are the default and ?look=thread previews Thread.
 *  Roll a site back by setting it to false. */
export const THREAD_DEFAULTS: Record<string, boolean> = { padel: true, pickleball: true, stackrecs: true, skin: true, discgolf: true, audio: true, simracing: true, tennis: true, laptop: true, coffee: true, running: true, keyboard: true, monitor: true, camera: true, sleep: true, fragrance: true, climbing: true };
export const threadDefaultFor = (nicheId: string) => THREAD_DEFAULTS[nicheId] ?? false;
/** PadelRecs (the pilot), PickleballRecs (owner 2026-11-19: next after padel), StackRecs (Build + Grow pilot, owner
 *  2026-11-19), which is built on the Thread pages from the start, SkinRecs and DiscGolfRecs (owner 2026-11-20), AudioRecs
 *  (owner design handoff 2026-11-21). */
export const threadSite = (nicheId: string) => nicheId === "padel" || nicheId === "pickleball" || nicheId === "stackrecs" || nicheId === "skin"
  || nicheId === "discgolf" || nicheId === "audio" || nicheId === "simracing" || nicheId === "tennis" || nicheId === "laptop" || nicheId === "coffee" || nicheId === "running" || nicheId === "keyboard" || nicheId === "monitor" || nicheId === "camera" || nicheId === "sleep" || nicheId === "fragrance" || nicheId === "climbing";
/** Thread addresses that moved (a 301 from the old one, next.config.ts redirects): the sore-arms ranking is named for tennis
 *  elbow (owner 2026-11-19). */
/** The tennis elbow ranking's slug: the ranking, the elbow guide's picks and links, and the home's Top picks all read it. */
export const ELBOW_SLUG = "best-padel-rackets-for-tennis-elbow";
export const THREAD_MOVED: { from: string; to: string }[] = [
  { from: "/rankings/best-padel-rackets-for-sore-arms", to: `/rankings/${ELBOW_SLUG}` },
];
/** A site's ranking pages that may be too short to show (fewer than 5 qualifying products): while a list doesn't show, its
 *  address 308s to the category page instead of a 404, so search traffic to the live page keeps landing (owner 2026-12-09,
 *  SleepRecs: Reddit-only products came off lists in the port). Once the list is long enough again, the ranking shows. */
export const SHORT_LIST_HOME: Record<string, Record<string, string>> = {
  sleep: { "best-mattresses": "/mattresses", "best-mattress-toppers": "/mattress-toppers", "best-pillows": "/pillows",
    "best-sheets-and-bedding": "/sheets-and-bedding", "best-weighted-blankets": "/weighted-blankets",
    "best-sleep-accessories": "/sleep-accessories", "best-bed-cooling-systems": "/bed-cooling" },
  // FragranceRecs (2026-12-10, the redesign port): the For lists to their type pages, the trait lists to the catalogue.
  fragrance: { "best-mens-fragrances": "/mens-fragrances", "best-womens-fragrances": "/womens-fragrances", "best-unisex-fragrances": "/unisex-fragrances",
    "best-fragrances": "/fragrances", "longest-lasting-fragrances": "/fragrances", "best-compliment-getter-fragrances": "/fragrances",
    "best-summer-fragrances": "/fragrances", "best-winter-fragrances": "/fragrances", "best-office-fragrances": "/fragrances",
    "best-value-fragrances": "/fragrances" },
};
/** Optional accounts (#516, drizzle/0028): PadelRecs, PickleballRecs and SkinRecs (owner 2026-11-20: the same as padel;
 *  on skin the level and side fields are the review form's Skin type and Main concern; DiscGolfRecs
 *  (owner 2026-11-20): Level and Throw, RHBH and the like). A site here
 *  needs 0028 (and 0030, trusted members) applied to its schema first. Elsewhere the account pages and APIs answer 404. */
// RunningRecs (2026-12-03, the community port): needs 0028 + 0030 on runningrecs first.
// KeyboardRecs (owner 2026-12-03, the redesign port): needs 0028 + 0030 on keyboardrecs first.
// MonitorRecs (owner 2026-12-03, the redesign port): the same; needs 0028 + 0030 on monitorrecs first.
// CameraRecs (owner 2026-12-04, the redesign port): the same; needs 0028 + 0030 on camerarecs first.
// CoffeeRecs (owner 2026-12-04, the community port): the same; needs 0028 + 0030 on coffeerecs first.
// SleepRecs (owner 2026-12-09, the redesign port): the same; needs 0028 + 0030 on sleeprecs first.
// FragranceRecs (2026-12-10, the redesign port): the same; needs 0028 + 0030 on fragrancerecs first.
// LaptopRecs (2026-12-09, onto the monitor/keyboard setup): the same; needs 0028 + 0030 on laptoprecs first.
// ClimbingRecs (2026-12-09, the redesign port): the same; needs 0028 + 0030 on climbingrecs first.
export const ACCOUNT_SITES = ["padel", "pickleball", "skin", "discgolf", "running", "keyboard", "monitor", "coffee", "camera", "laptop", "sleep", "fragrance", "climbing"];
/** Member stories (owner 2026-11-20): a PadelRecs pilot, ended 2026-12-05 when padel got Discussions (the forum shows the same
 *  stories rows; /stories redirects there, lib/thread/look.ts forumMove). No site has the stories pages now. */
export const storiesSite = (_nicheId: string) => false;
/** Following a racket page with a daily email (drizzle/0034, owner 2026-11-21): PadelRecs first. Another site needs 0034 on
 *  its schema, then its id here. */
export const FOLLOW_SITES = ["padel"];
export const followSite = (nicheId: string) => FOLLOW_SITES.includes(nicheId);
/** The racket page's fit check as the page's core (owner OK 2026-11-22, lib/thread/fit-core.ts): picks, a fit label, three
 *  lines with source chips, better picks and a two-tap box. Rollback: take a site out and it shows the earlier "Is this
 *  racket right for me?" card again; ?fit=classic shows that card on any page for a side-by-side look. */
export const FIT_CORE_SITES: string[] = [];
/** Owner 2026-11-22: padel back on the classic card (the fit check above was "too overwhelming"); on a poor or cautious
 *  fit it names 1 or 2 better rackets as plain links (lib/thread/fit-core.ts betterPicks), in place of "Better for you". */
export const EASIER_PICKS_SITES = ["padel"];
export const easierPicksSite = (nicheId: string) => EASIER_PICKS_SITES.includes(nicheId);
export const fitCoreSite = (nicheId: string) => FIT_CORE_SITES.includes(nicheId);
export const accountSite = (nicheId: string) => ACCOUNT_SITES.includes(nicheId);
/** The community forum (owner mocks 2026-12-01): PickleballRecs first, in the pop preview. Posting needs drizzle/0042. */
// RunningRecs (owner 2026-12-03, the community port): needs 0025, 0031-0033, 0035, 0038 and 0042-0046 on runningrecs first.
// KeyboardRecs (owner 2026-12-03): Discussions as on DiscGolfRecs; needs 0025, 0031-0033, 0035, 0038, 0042-0046 on keyboardrecs.
// SimRacingRecs (owner 2026-12-03): the same; needs 0035, 0038, 0042-0046 on simracingrecs (0028-0034 were applied 2026-11-21).
// TennisRecs (owner 2026-12-03): the same; needs 0038, 0042-0046 on tennisrecs (0028-0035 already there).
// MonitorRecs (owner 2026-12-03): Discussions as on KeyboardRecs; needs 0025, 0031-0033, 0035, 0038, 0042-0046 on monitorrecs.
// CameraRecs (owner 2026-12-04): the same; needs 0025, 0031-0033, 0035, 0038, 0042-0046 on camerarecs.
// SleepRecs (owner 2026-12-09): the same; needs 0021-0046 on sleeprecs (it tracks 0000-0020 only).
// FragranceRecs (2026-12-10): the same; needs 0021-0046 on fragrancerecs (it tracks 0000-0020 only).
// ClimbingRecs (2026-12-09, the redesign port): the same; needs 0021-0046 on climbingrecs.
// CoffeeRecs (owner 2026-12-04): Discussions as on MonitorRecs; see the migration list in the PR.
// PadelRecs (owner 2026-12-05): Discussions as on PickleballRecs; needs 0042-0046 on padelrecs (0025, 0031-0038 already there).
// The forum shares the stories table, so the member-stories pages move to /discussions (storiesSite off, look.ts redirect).
// LaptopRecs (2026-12-09): Discussions as on MonitorRecs; needs 0029-0046 on laptoprecs (it stops at 0028).
export const FORUM_SITES = ["padel", "pickleball", "skin", "discgolf", "audio", "running", "keyboard", "simracing", "tennis", "monitor", "coffee", "camera", "laptop", "sleep", "fragrance", "climbing"];
export const forumSite = (nicheId: string) => FORUM_SITES.includes(nicheId);
/** Forum sites whose product pages use the community page (app/thread/community-paddle-body.tsx). PickleballRecs went back
 *  to the PadelRecs-style v13 page on 2026-12-04 (owner), SkinRecs, DiscGolfRecs and AudioRecs the same day, RunningRecs once its creator reviews landed (#886), CoffeeRecs on 2026-12-05 once its creator cards (#900) and page text (#903) landed, KeyboardRecs once its creator cards and page text landed (2026-12-08), all keeping their discussion: re-add it here to bring the community page back. */
// PadelRecs (2026-12-05): Discussions on (#917) but racket pages stay on the v13 page, as PickleballRecs.
// MonitorRecs (owner OK 2026-12-08): the v13 page once its creator cards land, discussion kept.
// SleepRecs (2026-12-09, the redesign port): the v13 page from the start (5+ cards), the thin template under that, discussion kept.
// CameraRecs (2026-12-09): the v13 page once its creator cards and page text (tldrs.json, reviewer-wrapups.json) are in.
// LaptopRecs (2026-12-09): the same, with its creator cards and page text in; Discussions and COMMUNITY_PAGE_OFF go together.
export const COMMUNITY_PAGE_OFF = ["padel", "pickleball", "skin", "discgolf", "audio", "running", "coffee", "simracing", "tennis", "monitor", "keyboard", "laptop", "camera", "sleep", "fragrance", "climbing"];
export const communityPageOn = (nicheId: string) => forumSite(nicheId) && !COMMUNITY_PAGE_OFF.includes(nicheId);
/** Each Thread site's quick match, as its home shows it: "engine" = level · style · arm (app/thread/live/lists.tsx MatchBox,
 *  with the site's own styles and arm words), "skin" = skin type · goal · sensitive (live/skin-match.tsx). A site not listed
 *  has none, so its ranking pages show no "See how you match" card (owner report 2026-11-21: SkinRecs showed padel's). */
/** "laptop" = what you use it for · what you want · quiet fans (lib/laptop-match.ts, app/thread/live/laptop-match.tsx). */
/** "coffee" = what you make · what you want · quiet (lib/coffee-match.ts, app/thread/live/coffee-match.tsx). */
/** "monitor" = what you use it for · size · high refresh (lib/monitor-match.ts, app/thread/live/monitor-match.tsx). */
/** "camera" = what you shoot · sensor size · swap lenses (lib/camera-match.ts, app/thread/live/camera-match.tsx). */
/** "sleep" = sleep position · what you want · shared bed (lib/sleep-match.ts, app/thread/live/sleep-match.tsx). */
/** "fragrance" = what you wear it for · season · lasts all day (lib/fragrance-match.ts, app/thread/live/fragrance-match.tsx). */
/** "climbing" = what you climb · level · comfort first (lib/climbing-match.ts, app/thread/live/climbing-match.tsx). */
/** "keyboard" = what you use it for · size · wireless (lib/keyboard-match.ts, app/thread/live/keyboard-match.tsx). */
/** "running" = run type · surface · feel, plus Stable (lib/running-match.ts, app/thread/live/running-match.tsx). */
export const QUICK_MATCH: Record<string, "engine" | "skin" | "laptop" | "coffee" | "running" | "keyboard" | "monitor" | "camera" | "sleep" | "fragrance" | "climbing"> = { padel: "engine", pickleball: "engine", discgolf: "engine", skin: "skin", tennis: "engine", laptop: "laptop",
  coffee: "coffee", running: "running", keyboard: "keyboard", monitor: "monitor", camera: "camera", sleep: "sleep", fragrance: "fragrance", climbing: "climbing" };
export const quickMatchFor = (nicheId: string) => QUICK_MATCH[nicheId] ?? null;
/** The PadelRecs v3 pages (home, catalogue, product page, compare, rankings; owner 2026-11-21) and the sites rolled onto them
 *  (V3-ROLLOUT-BRIEF: AudioRecs first). No score anywhere on these. */
// LaptopRecs (owner 2026-11-24: "change laptop ... to the new design", PickleballRecs as the default copy).
// CoffeeRecs (owner 2026-11-28: coffee is the next fully built site, the same path as pickleball, skin and disc golf).
// RunningRecs (owner 2026-12-03: the sites that never had a redesign move onto the PickleballRecs template).
export const V3_SITES = ["padel", "audio", "simracing", "tennis", "pickleball", "discgolf", "skin", "laptop", "coffee", "running", "keyboard", "monitor", "camera", "sleep", "fragrance", "climbing"];
export const v3Site = (nicheId: string) => V3_SITES.includes(nicheId);

/** The v3 home's two community sections, per site (owner 2026-11-22). "Just in" only where model years are real (padel,
 *  pickleball, tennis): being added to the catalogue doesn't make a product new, so sim racing and audio don't get it.
 *  "Latest questions" and /questions on every v3 site. */
// TennisRecs waits (PM 2026-11-22): its year column is a placeholder (2026 on all 211 rackets) until the tennis year fix
// (#633 and the tennis audit sheet, owner OK pending) lands. Flip TENNIS_YEARS_READY to true then.
const TENNIS_YEARS_READY = true; // years filled 2026-11-22 (owner OK); unknown ones are skipped (lib/thread/tennis-notes.ts)
const JUST_IN_SITES = ["padel", "pickleball", ...(TENNIS_YEARS_READY ? ["tennis"] : [])];
export const justInSite = (nicheId: string) => JUST_IN_SITES.includes(nicheId);
export const questionsSite = (nicheId: string) => v3Site(nicheId);
/** Each site's words for its questions: what a question is about ("any racket…"), the products in a sentence, and their
 *  page ("from every racket page"). */
const QUESTION_WORDS: Record<string, { one: string; many: string; page: string }> = {
  padel: { one: "racket", many: "padel rackets", page: "racket" },
  pickleball: { one: "paddle", many: "pickleball paddles", page: "paddle" },
  tennis: { one: "racket", many: "tennis rackets", page: "racket" },
  simracing: { one: "sim racing product", many: "sim racing gear", page: "product" },
  audio: { one: "headphone or IEM", many: "headphones and IEMs", page: "product" },
  skin: { one: "product", many: "skincare", page: "product" },
  laptop: { one: "laptop", many: "laptops", page: "laptop" },
  coffee: { one: "product", many: "coffee gear", page: "product" },
  keyboard: { one: "keyboard", many: "keyboards", page: "keyboard" },
  monitor: { one: "monitor", many: "monitors", page: "monitor" },
  camera: { one: "camera", many: "cameras", page: "camera" },
  sleep: { one: "product", many: "sleep products", page: "product" },
  fragrance: { one: "fragrance", many: "fragrances", page: "fragrance" },
  climbing: { one: "product", many: "climbing gear", page: "product" },
  running: { one: "shoe", many: "running shoes", page: "shoe" },
};
export const questionWords = (nicheId: string) => QUESTION_WORDS[nicheId] ?? QUESTION_WORDS.padel!;

/** The sites whose schema has comments.post_type (drizzle/0035): they save a post's Question or Tip and show it as its flair
 *  (owner OK 2026-11-22). Add a site here once 0035 has run on its schema; until then it keeps the words rule (sim racing,
 *  skin and audio for now). */
const POST_TYPE_SITES = ["padel", "pickleball", "tennis", "discgolf", "skin", "keyboard", "monitor", "coffee", "camera", "laptop", "sleep", "fragrance", "climbing"];
export const postTypeSite = (nicheId: string) => POST_TYPE_SITES.includes(nicheId);

/** "From around the web" v2 on the racket page (owner mock 2026-11-22, app/thread/live/web-v2.tsx): source tabs, video
 *  thumbnails, Reddit and blog tiles with a real short quote, the sentiment on the right, Show N more. Rollback: take a site
 *  out and it shows the earlier two-column box (live/racket-v7b.tsx WebSources) again; ?web=classic shows that box on any
 *  page for a side-by-side look. */
export const WEB_V2_SITES = ["padel"];
export const webV2Site = (nicheId: string) => WEB_V2_SITES.includes(nicheId);

/** The creator-centred product page (owner direction 2026-11-22, iemranking-style: what YouTube and blog creators said, as
 *  words), a preview for now: on these sites ?view=creators on a product page with creator data (CREATOR_PAGE_SLUGS, the
 *  demo fixture db/creators/<site>.json) shows app/thread/creators/[slug]; the live product pages are unchanged. */
export const CREATOR_PAGE_SITES = ["pickleball", "padel", "discgolf"];
export const CREATOR_PAGE_SLUGS: Record<string, string[]> = { pickleball: ["11six24-vapor-power-2", "six-zero-black-opal-14mm", "six-zero-coral-pro-16mm"],
  // PadelRecs: the 20 most-researched rackets (preview only: CREATOR_PAGE stays off for padel).
  padel: ["bullpadel-vertex-05-2026", "nox-at10-genius-18k-2026", "wilson-endure-pro-v1-2026", "bullpadel-vertex-05-geo-2026", "nox-at10-genius-12k-alum-xtrem-2026", "bullpadel-neuron-02-edge-2026", "siux-electra-pro-st5-2026", "adidas-metalbone-3-5-2026", "head-coello-pro-2026", "bullpadel-xplo-2026", "bullpadel-neuron-02-2026", "adidas-metalbone-hrd-plus-3-5-2026", "wilson-defy-pro-v1-2025", "babolat-viper-soft-juan-lebron-3-0-2026", "babolat-viper-juan-lebron-3-0-2026", "nox-ea10-ventus-hybrid-12k-2026", "wilson-endure-v1-2026", "head-coello-motion-2026", "bullpadel-hack-04-2025", "wilson-bela-pro-v3-2025"] };
export const CREATOR_VIEW = "creators";
/** The PickleballRecs "pop" redesign preview (owner handoff 2026-11-30): ?view=pop on the home (and, as they are built, the
 *  other pages) serves app/thread/pop/…. Pickleball only. */
export const POP_VIEW = "pop";
export const POP_SITES = ["pickleball"];
export const creatorPageFor = (nicheId: string, slug: string) => CREATOR_PAGE_SITES.includes(nicheId)
  && (CREATOR_PAGE_SLUGS[nicheId] ?? []).includes(slug);

/** THE creator page switch (owner "yes" 2026-11-22, first live wave): on these sites a product with CREATOR_MIN_REVIEWS or
 *  more creator reviews (one per reviewer, TikTok channels once) gets the creator page (app/thread/creator-page.tsx) at its
 *  normal address, and "/" gets the creators home (app/thread/creators-home-body.tsx). Every other product keeps today's
 *  page. Set a site to false to switch it all off at once. */
// DiscGolfRecs (2026-11-24, #695): the 20 discs with creator reviews switch on once the cards are in discgolfrecs.creator_reviews.
// CoffeeRecs (2026-11-28): on from the port; a product shows the creator page once its cards are in coffeerecs.creator_reviews.
// AudioRecs (2026-11-28, wave 1): a product shows the creator page once it has 3+ cards in audiorecs.creator_reviews; every
// other product keeps today's v3 page (no thin template and no creators home until the wave is in).
export const CREATOR_PAGE: Record<string, boolean> = { pickleball: true, skin: true, padel: true, laptop: true, discgolf: true, coffee: true, audio: true, running: true, keyboard: true, monitor: true, camera: true , simracing: true, tennis: true, sleep: true, fragrance: true, climbing: true };
export const creatorPageOn = (nicheId: string) => CREATOR_PAGE[nicheId] ?? false;
/** The creators home at "/" (app/thread/creators-home-body.tsx), apart from the product page switch: SkinRecs (owner "Yes,
 *  Skin next" 2026-11-23) moves its product pages first and keeps its own home for now. PadelRecs (owner 2026-11-24: "we can
 *  use pickleball from now on as the default copy for the sites"): false brings back padel's v3 home. */
// SkinRecs (2026-11-26, PM brief: the whole site onto the PickleballRecs template, its own soft look): false brings back its v3 home.
// RunningRecs (2026-12-03): the community home, as PickleballRecs and SkinRecs.
export const CREATOR_HOME: Record<string, boolean> = { pickleball: true, padel: true, laptop: true, skin: true, coffee: true, running: true, keyboard: true, monitor: true, camera: true, audio: true, discgolf: true , simracing: true, tennis: true, sleep: true, fragrance: true, climbing: true };
export const creatorHomeOn = (nicheId: string) => creatorPageOn(nicheId) && (CREATOR_HOME[nicheId] ?? false);
export const CREATOR_MIN_REVIEWS = 3;
/** Creator (reviewer) pages at /creators and /creators/<slug> (owner 2026-11-27, PickleballRecs pilot): one per creator with
 *  5+ live reviews (lib/thread/reviewers.ts). Padel, disc golf and skin switch on here once their profiles are filled
 *  (db/creators/reviewer-profiles.json). */
export const REVIEWER_PAGES: Record<string, boolean> = { pickleball: true, padel: true };
export const reviewerPagesOn = (nicheId: string) => REVIEWER_PAGES[nicheId] ?? false;
/** Review consensus as 2-3 labelled blocks (owner pilot 2026-11-28, "Why reviewers like it" / "Watch out for" / one optional
 *  note) in place of one paragraph, where db/creators/reviewer-wrapups.json has `blocks`. Padel, skin and disc golf switch on
 *  here once theirs are rewritten. */
export const CONSENSUS_BLOCKS: Record<string, boolean> = { pickleball: true, padel: true, skin: true, discgolf: true, audio: true };
export const consensusBlocksOn = (nicheId: string) => CONSENSUS_BLOCKS[nicheId] ?? false;
/** Paddle page v13 (owner handoff 2026-11-28, "yes lets do it on pickaball"): one "What everyone says" card (the short
 *  version, what they agree on, often compared to, at a glance), then "One by one" and "Community". Only products with
 *  PADDLE_V13_MIN or more reviews; thinner ones keep the current layout. false brings the current layout back everywhere. */
export const PADDLE_V13: Record<string, boolean> = { pickleball: true, padel: true, skin: true, audio: true, discgolf: true, running: true, coffee: true , simracing: true, tennis: true, monitor: true, keyboard: true, laptop: true, camera: true, sleep: true, fragrance: true, climbing: true };
export const PADDLE_V13_MIN = 5;
export const paddleV13On = (nicheId: string, reviews: number) => (PADDLE_V13[nicheId] ?? false) && reviews >= PADDLE_V13_MIN;
/** The "energy" paddle page pilot (owner 2026-11-29, app/thread/energy-page.tsx): these slugs get the bolder layout, the
 *  rest stay on v13, so engagement can be compared at the December check. The 20 paddles with the most reviews on
 *  2026-11-29. An empty list (or removing the site) brings v13 back everywhere. */
// Key renamed from "pickleball" on 2026-12-04 so no paddle gets the energy page; rename it back to restore the pilot.
export const ENERGY_PILOT: Record<string, string[]> = { pickleball_off: ["honolulu-j6cr", "selkirk-omni", "mark-unmarked", "luzz-cannon",
  "vatic-pro-v-sol-pro", "honolulu-j2cr", "11six24-vapor-power-2", "luzz-pro-4-inferno", "joola-perseus-pro-iv", "luzz-cannon-xpp-m1",
  "luzz-glider-2026-hybrid", "pickleball-apes-charm", "six-zero-coral-pro-16mm", "11six24-ultre-power-2", "vatic-pro-saga",
  "enhance-mpp-turbo", "selkirk-slk-era-power", "six-zero-black-opal-14mm", "honolulu-j2nf", "pickleball-apes-pulse"] };
/** Sites where EVERY paddle on the v13 page gets the energy layout (owner 2026-11-29: "roll it for the whole site"; the sites
 *  are two weeks old, so there is no traffic to compare a pilot against). False falls back to the ENERGY_PILOT list. */
// Off since 2026-12-04 (owner: PickleballRecs back on the PadelRecs-style v13 page, with its discussion).
export const ENERGY_ALL: Record<string, boolean> = { pickleball: false };
export const energyOn = (nicheId: string, slug: string) => (ENERGY_ALL[nicheId] ?? false) || (ENERGY_PILOT[nicheId] ?? []).includes(slug);
/** Sites where every live product uses the creator page design, also under CREATOR_MIN_REVIEWS reviews (PickleballRecs, owner
 *  2026-11-27 via PM: "yes same for pickaball"; PadelRecs, owner
 *  2026-11-27: "all pages on the site to have the same look"). Such a thin page shows the head, the shops and the review
 *  cards it has, and leaves out everything that sums up across reviews (TL;DR, review consensus, the at-a-glance table):
 *  "a summary for 1 or 2 reviews is silly". False brings back the usual product page under the minimum. */
// DiscGolfRecs and SkinRecs (owner 2026-11-27): every live product on the new design too.
// CoffeeRecs (2026-11-28, the same as disc golf and skin): every live product on the new design.
// RunningRecs (2026-12-03): every live shoe on the new design; no creator cards yet, so every page is thin until they come.
export const THIN_CREATOR_PAGE: Record<string, boolean> = { pickleball: true, padel: true, discgolf: true, skin: true, coffee: true, running: true, keyboard: true, monitor: true, camera: true , simracing: true, tennis: true, laptop: true, sleep: true, fragrance: true, climbing: true };
export const thinCreatorPageOn = (nicheId: string) => creatorPageOn(nicheId) && (THIN_CREATOR_PAGE[nicheId] ?? false);
/** Creator pages on a site that is not a Thread site (LaptopRecs, 2026-11-24): proxy.ts serves its product addresses for the
 *  products in db/creators/<site>-pages.json from app/thread/creator-product/[slug], which shows the creator page when the
 *  product has CREATOR_MIN_REVIEWS or more reviews in the database (drizzle/0039-0041) and today's product page otherwise.
 *  Thread links (lib/thread/look.ts th) stay plain addresses there, and the page leaves out the Thread-only parts (the fit
 *  check, the vote boxes, the discussion). Set CREATOR_PAGE to false for the site to switch it off. */
// LaptopRecs moved onto the Thread pages (2026-11-24), so its creator pages come from the Thread product page like
// PickleballRecs'. The list stays for a future non-Thread site.
/** Sites whose vote boxes also count votes imported from owner posts on Reddit (owner 2026-11-24: one box, merged display,
 *  rows kept apart in the DB with network "reddit", scripts/import-reddit-votes.mts). The box says where its votes come from. */
export const VOTE_SOURCE_NOTE: Record<string, string> = {
  laptop: "Votes come from LaptopRecs users and from owner posts and comments on Reddit.",
};
export const CREATOR_PLAIN_SITES: string[] = [];
export const creatorPlainSite = (nicheId: string) => CREATOR_PLAIN_SITES.includes(nicheId);

/** The v4 look (owner handoff "pickleballrecs-handoff 2", 2026-12-04): Schibsted Grotesk, #f3f1ea page, white 1px cards with 16px
 *  corners, the white header with the lowercase marker logo. PickleballRecs first; the other sites follow once it works. */
// PadelRecs next (owner 2026-12-05: "make the switch for other sites", padel first, each site keeps its own accent).
// RunningRecs next (owner 2026-12-05): it keeps the sport home. The non-sport sites (SkinRecs, CoffeeRecs, AudioRecs) wait for
// their own v4 template (owner mock "SkinRecs Home"); the code for them (grouped rankings hub, site fit checks) is ready.
// SkinRecs (owner 2026-12-05): v4 with its own home (the "SkinRecs Home" mock: skin hero, Step by step tiles, medical note).
// CoffeeRecs (owner 2026-12-05, "yes lets go"): the same non-sport home, with tiles per category.
// AudioRecs (owner 2026-12-05, "Start AudioRecs"): onto the template (creators home, shared look) and the same non-sport home.
// DiscGolfRecs (owner 2026-12-05, "lets keep going"): the creators home with the sport v4 home, its own words and colours.
// SimRacingRecs (owner 2026-12-05, "Start SimRacing"): creator pages (0039-0041 on simracingrecs), the creators home and v4.
// TennisRecs (owner 2026-12-05, "lets do tennis"): creator pages (0039-0041 on tennisrecs), the creators home and v4, clay accent.
// SleepRecs (2026-12-09, the redesign port): the non-sport v4 home (tiles per category), as CoffeeRecs, night-blue ink, lavender accent.
// FragranceRecs (2026-12-10, the redesign port): the same non-sport home (Men, Women, Unisex tiles), plum ink, champagne accent.
// CameraRecs (2026-12-09, PM brief "move camera onto v4"): the non-sport home (By category tiles), its blue accent (.th-ca).
// KeyboardRecs (PM 2026-12-09, owner: every converted site on the PickleballRecs v4 look): the non-sport home with type tiles.
// MonitorRecs (PM for the owner, 2026-12-09): the non-sport home with type tiles, its violet accent.
// ClimbingRecs (2026-12-09, the redesign port): straight onto v4 with the sport home, petrol ink and rope-orange accent.
export const V4_SITES = ["pickleball", "padel", "running", "skin", "coffee", "audio", "discgolf", "simracing", "tennis", "keyboard", "laptop", "camera", "monitor", "sleep", "fragrance", "climbing"];
export const v4Site = (id: string) => V4_SITES.includes(id);
