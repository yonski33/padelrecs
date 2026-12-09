// The creator-centred product page, built to the owner's creator-page mockup (2026-11-22, its source unpacked in the
// shared notes: spacing, type scale, colours, card structure and section order copied from it). Owner direction: an
// iemranking-style page of what YouTube and blog creators said. A preview: proxy.ts serves it for ?view=creators on a
// product with creator data (lib/thread/sites.ts creatorPageFor); the live product page is unchanged. Cached like the live
// product pages (ISR); the cards' filter, sort, Read more and Show more run in the browser (live/creator-reviews.tsx).
// Order, as the mock: the head (photo · name, TL;DR "from N creator reviews", Check price · Specs) → a rule → Creator
// What reviewers agree on (stance bar, cards, likes and concerns) → the at-a-glance table beside How it plays and Where to buy → Creator reviews.
// Data: db/creators/<site>.json (lib/thread/creator-data.ts), a static demo fixture; the photo, specs and shop link are the
// product's own (racketData). Words, never invented scores; a number only where the creator published one; no prices
// (none are stored yet); no Reddit card (no Reddit data staged for these paddles yet).
import { Fragment, type ReactNode } from "react";
import { Shell } from "./shell";
import { racketData, type RvCard } from "./racket-data";
import { threadRows, skinOf, traitCounts, traitGroup, realVotes } from "./data";
import { sentimentOverrides } from "../../db/sentiment-tally";
import { styleTag, reviewerLean, voteLean, levelTag } from "../../lib/thread/style-tag";
import { plural } from "./ui";
import { niche } from "../../lib/niche";
import { withoutYear } from "../../lib/brand-name";
import { oneShape } from "../../lib/thread/shape";
import { amazonButton } from "../../lib/amazon-offer";
import { amazonPhoto } from "../../lib/amazon-photos";
import { websiteButton } from "../../lib/product-links";
import { JsonLd, crumbs } from "./seo";
import { catalogLabel, catalogPath, productHref } from "../../lib/niche";
import { STANCE_LABEL, lowestOffer, shortShop, usd, reviewLists, cardList, agreeChips, stanceLine, stanceCounts, howItPlays, howMinFor, langCode, platform, scoreText, takeaway,
  wordTone, howTitleFor, attrSummary, type AttrKey, type CreatorReview, type CreatorPage, type ReviewEntry } from "../../lib/thread/creators";
import { LaptopFitCard } from "./live/laptop-match";
import { CoffeeFitCard } from "./live/coffee-match";
import { KeyboardFitCard } from "./live/keyboard-match";
import { MonitorFitCard } from "./live/monitor-match";
import { CameraFitCard } from "./live/camera-match";
import { SleepFitCard } from "./live/sleep-match";
import { FragranceFitCard } from "./live/fragrance-match";
import { NewerVersion } from "./newer-version";
import { padelListData } from "./padel-list-data";
import { configAxisFor, configCell, configSite, textSlugs } from "../../lib/thread/creator-config";
import { creatorPage, creatorSlugs, creatorHome, thinCreatorPage } from "../../lib/thread/creator-data";
import { contrast } from "../../lib/thread/creator-home";
import { threadTitle } from "../../lib/thread/web-sources";
import roundups from "../../db/creators/reddit-roundups.json";
import wrapups from "../../db/creators/reviewer-wrapups.json";
import tldrs from "../../db/creators/tldrs.json";
import aliases from "../../db/creators/aliases.json";
import bestFor from "../../db/creators/best-for.json";
import { expertPicks, outletKey, placeText, badgeOf, picksSummary, type ShownPick } from "../../lib/thread/expert-lists";
import { creatorPageFor, CREATOR_VIEW, CREATOR_MIN_REVIEWS, creatorPageOn, creatorPlainSite, thinCreatorPageOn } from "../../lib/thread/sites";
import { Avatar, SourceCard, CreatorReviews } from "./live/creator-reviews";
import { VideoProvider } from "./live/video-overlay";
import { reviewerGrade, splitText, playersLean, disagreement, pickLine, PLAYERS_MIN } from "../../lib/thread/agree-grade";
import { MentionsProvider, MentionText, type MentionTarget } from "./live/mention-links";
import padelMentions from "../../db/creators/padel-mentions.json";
import { selfFamily, yearContext, type MentionYears } from "../../lib/thread/mention-years";
import { mentionIndex, namedIds, selfRefKeys, type MentionAliases } from "../../lib/thread/mention-links";
import { Comments } from "./live/comments";
import { th } from "../../lib/thread/look";
import { PollCard } from "./live/racket-v7b";
import { CompactFit } from "./live/creator-fit";
import { SkinCompactFit } from "./live/skin-match";
import { playersWord, dayLabel } from "../../lib/thread/web-sources";
import { StickyPrice } from "./live/sticky-price";
import { GlanceTable } from "./live/glance-table";
import { TraitVotes } from "./live/trait-votes";
import { traitGroupsFor, audioCreatorGroupsFor } from "../../lib/thread/traits";
import { traitSeed } from "../../lib/thread/trait-seed";
import { creatorVoteGroups } from "../../lib/thread/creator-votes";
import { siteSentiment } from "../../lib/thread/site-sentiment";
import { W } from "../../lib/thread/words";
import { mentions } from "../../lib/thread/mentions";
import { padelOffers, newestCheck, type ShopOffer } from "../../lib/padel-offers";
import { storiesSite, VOTE_SOURCE_NOTE, consensusBlocksOn, paddleV13On, energyOn, forumSite, v4Site } from "../../lib/thread/sites";
import { forumThreads } from "./forum-data";
import { paddleReviews } from "./paddle-reviews";
import { EnergyPage, ExpertBox, type EnergyRow, type EnergyPick } from "./energy-page";
import { EnergyReviews } from "./live/energy-reviews";
import compareLines from "../../db/creators/compare-lines.json";
import reviewPoints from "../../db/creators/review-points.json";
import { specPills } from "../../lib/thread/spec-pills";
import { racketStories } from "./stories-data";
import { MemberMark } from "./live/member-mark";
import { reviewerHrefs } from "./reviewers-data";
import "./creators.css";



/** "YouTube, TikTok and blogs": the sources these reviews come from, in that order. */
const sourceList = (rs: { kind: string }[]) => { const k = new Set(rs.map(r => r.kind));
  const l = [k.has("youtube") && "YouTube", k.has("tiktok") && "TikTok", k.has("blog") && "blogs"].filter((x): x is string => !!x);
  return l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0] ?? "reviewers"; };
/** A row's key point (owner 2026-11-23): the stored short line (70 characters or fewer); without one, the summary's first
 *  sentence cut at a word to 70 characters. Never the longer summary. */
const KP_MAX = 70;
function keyPoint(x: { keyPoint?: string | null; short: string }): string {
  const k = x.keyPoint?.trim();
  if (k && k.length <= KP_MAX) return k;
  const t = (k || takeaway(x.short)).trim();
  return t.length <= KP_MAX ? t : `${t.slice(0, t.lastIndexOf(" ", KP_MAX - 1)).replace(/[,;:]$/, "")}…`;
}
/** "Nov 22": a price check's day, short. */
const shortDay = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const STYLE_WORD = { control: "Control", power: "Power", balance: "All-round" } as const;
const KEYS = ["pos", "mix", "neg"] as const;
/** The fewest stored Reddit posts a paddle needs before either Reddit box shows (owner via PM 2026-11-24: "about 5"). */
export const REDDIT_MIN_POSTS = 5;
/** SkinRecs (owner "Yes, Skin next" 2026-11-23): the same page in its own soft look (creators.css .th-skin block), its own
 *  tags, fit check (the skin engine, as on its product page) and vote groups (lib/thread/creator-votes.ts). */
const SKIN = niche.id === "skin";
/** LaptopRecs (2026-11-24): the creator page on a site that is not a Thread site, so without the Thread-only parts (the fit
 *  check runs on the padel-style engine, the vote boxes and the discussion on Thread tables). Its reviews carry the config
 *  each reviewer tested (lib/thread/creator-config.ts): a "Reviewed: ..." line per card, config chips, a Config column. */
const PLAIN = creatorPlainSite(niche.id);
/** LaptopRecs on the Thread pages (2026-11-24): its own fit check (live/laptop-match.tsx) in place of the padel-style one. */
const LT = niche.id === "laptop";
/** CoffeeRecs on the Thread pages (2026-11-28): its own fit check (live/coffee-match.tsx), its category as the tag. */
const CF = niche.id === "coffee";
/** KeyboardRecs (2026-12-03, the redesign port): its own fit check (live/keyboard-match.tsx), its category as the tag. */
const KB = niche.id === "keyboard";
/** MonitorRecs (2026-12-03, the redesign port): KeyboardRecs' rules, with its own quick match (live/monitor-match.tsx). */
const MN = niche.id === "monitor";
/** CameraRecs (2026-12-04, the redesign port): MonitorRecs' rules, with its own quick match (live/camera-match.tsx). */
const CA = niche.id === "camera";
/** SleepRecs (2026-12-09, the redesign port): CoffeeRecs' rules, with its own quick match (live/sleep-match.tsx). */
const SL = niche.id === "sleep";
/** FragranceRecs (2026-12-10, the redesign port): SleepRecs' rules, with its own quick match (live/fragrance-match.tsx). */
const FR = niche.id === "fragrance";
/** AudioRecs on the creator page (2026-11-28): no fit card yet (its quick match lives on the home), its category as the tag. */
const AU = niche.id === "audio";
/** RunningRecs on this page (2026-12-04): like AudioRecs, its rows' pos/mix/neg come from the Reddit and web sweeps, so only real
 *  site votes are counted (SWEPT below) and the padel fit check stays off (it asks for padel styles). */
const RN = niche.id === "running";
/** CoffeeRecs on this page (2026-12-05): its rows' pos/mix/neg also come from the Reddit and web sweeps, so it counts real site
 *  votes only, like AudioRecs and RunningRecs; it keeps its own coffee fit card in the fit row. */
/** KeyboardRecs on this page (2026-12-08): its rows' pos/mix/neg come from the Reddit sweeps too, so it counts real site votes
 *  only; it keeps its own keyboard fit card in the fit row. */
/** SleepRecs (2026-12-09): its rows' pos/mix/neg come from the Reddit sweeps too, so it counts real site votes only. */
/** FragranceRecs (2026-12-10): its rows' pos/mix/neg come from the Reddit sweeps too, so it counts real site votes only. */
const SWEPT = AU || RN || CF || KB || SL || FR;
const CONFIGS = configSite(niche.id);
/** PadelRecs (2026-11-24, onto this page from its v7b racket page): the padel shops' own prices in the price box (lib/padel-offers.ts, from
 *  padelrecs.creator_prices since 2026-11-26), the Follow button in the head and the member stories that name the racket. */
const PADEL = niche.id === "padel";
/** The shown name: PadelRecs keeps the model year in brackets ("Bullpadel Vertex 05 (2026)", owner 2026-11-25, as on its
 *  other pages, padel-list named()); the other sites drop it (one row per model, no years in their names). */
const shown = (name: string, year?: number | null) => { const b = withoutYear(name); return PADEL && year && b !== name ? `${b} (${year})` : PADEL ? name : b; };

/** The older YouTube summaries (the earlier lane's web reviews, one per channel, racketData cards) as review cards on a thin
 *  page (owner 2026-11-27: "dont hide them"). Same card look; never counted as reviews (no TL;DR, table or count uses them).
 *  A video that already has a checked creator review on this product is left out (db/data.ts drops those rows too). */
function oldYouTubeCards(cards: RvCard[], have: ReviewEntry[]): ReviewEntry[] {
  const seen = new Set(have.map(x => x.video).filter(Boolean));
  const stance = (v: RvCard["verdict"]) => v === "positive" ? "pos" : v === "negative" ? "neg" : "mix";
  return cards.filter(c => c.kind === "youtube" && c.url && !(c.video && seen.has(c.video))).map(c => ({
    id: c.id, creator: c.who, kind: "youtube", type: "review", url: c.url!, channel: c.url!, lang: "en", date: c.at, video: c.video,
    len: c.len ?? null, chapters: c.chips ?? [], quote: null, quoteAt: null, stance: stance(c.verdict), summary: c.text, more: null,
    highlights: [], short: c.text, keyPoint: null, attrs: {}, score: null, measured: {}, alsoUrl: null, version: null, note: null,
    tie: null, stood: null, trade: null, compared: null }));
}

/** The creator page for one product, or null when it has no creator data (the caller then shows the usual page). */
export async function CreatorProductBody({ slug }: { slug: string }) {
  const [page0, d] = await Promise.all([creatorPage(niche.id, slug), racketData(slug)]);
  // Thin pages (lib/thread/sites.ts THIN_CREATOR_PAGE): a live product without a creator page still gets this design, with
  // the reviews and prices it has (lib/thread/creator-data.ts thinCreatorPage).
  const THIN_ON = thinCreatorPageOn(niche.id);
  const page: CreatorPage | null = page0 ?? (THIN_ON && d ? await thinCreatorPage(niche.id, slug) : null);
  if (!page || !d) return null;
  // The product's discussion. On a forum site (PickleballRecs back on this page, owner 2026-12-04) it carries what the
  // community page's discussion had: written reviews inside the thread and a link to the Discussions posts about it.
  const FORUM = forumSite(niche.id);
  const [talkReviews, forum] = FORUM ? await Promise.all([paddleReviews(d.r.id), forumThreads()]) : [undefined, null];
  const postsN = forum ? forum.threads.filter(t => t.community && t.rackets.includes(d.r.id)).length : 0, talkName = withoutYear(d.r.name);
  // Forum sites (owner file "PickleballRecs Product Comments", 2026-12-04): the comments in the modern look, titled for the site's
  // people ("Player discussion"; plain "Discussion" where the word is "owner" or "community") with a product-named prompt.
  const talkTitle = FORUM && !["owner", "community"].includes(W.person) ? `${W.Person} discussion` : "Discussion";
  const talkPrompt = `${W.person === "player" ? "Played with" : "Tried"} the ${talkName}? Share how it went`;
  const talk = <section className={`thc-sec2 thc-comments${FORUM ? " thc-cm2" : ""}`}><Comments page={`racket:${d.r.id}`} title={talkTitle} all={v4Site(niche.id)} avatars nicknames={niche.form.quickVote?.nicknames ?? []} reviews={talkReviews}
    {...(FORUM ? { modern: true, prompt: talkPrompt, placeholder: talkPrompt } : {})}/>
    {postsN > 0 && <a className="thc-seeall" href={`/discussions?q=${encodeURIComponent(talkName)}`}>{`${postsN} community ${postsN === 1 ? "post" : "posts"} about the ${talkName} →`}</a>}</section>;
  // Reviews include the TikTok takes (owner 2026-11-22): `rs` counts one per reviewer, `feed` holds every card.
  // Paddle page v3 (owner handoff 2026-11-26: every review count on the page agrees): one card per counted review, a TikTok
  // channel's older takes linked from its newest card (lib/thread/creators.ts cardList).
  const { counted: rs } = reviewLists(page), feed0 = cardList(page);
  // Best for, per review (db/creators/best-for.json): written from what each reviewer says the paddle suits.
  const bf = (bestFor as Record<string, Record<string, { who: string; why: string }>>)[niche.id] ?? {};
  // Expert "best X" lists (owner 2026-11-26, lib/thread/expert-lists.ts): where the outlet's full review is a card here, the
  // card carries its place as a badge; the other outlets go in the small "Picked in expert lists" box.
  const picks = expertPicks(niche.id, slug), byOutlet = new Map(picks.map(p => [outletKey(p.l.outlet), p]));
  const carded = new Set<string>();
  const feed = feed0.map(x => { const p = byOutlet.get(outletKey(x.creator)); if (p) carded.add(outletKey(x.creator));
    const y = bf[x.id] ? { ...x, bestFor: bf[x.id] } : x; return p ? { ...y, badge: p.label ? `${p.label} · ${p.l.title}` : placeText(p) } : y; });
  const listPicks = picks.filter(p => !carded.has(outletKey(p.l.outlet)));
  // Under CREATOR_MIN_REVIEWS reviews the product keeps its usual page, or (THIN_CREATOR_PAGE sites) gets the thin version
  // of this one: no TL;DR, no consensus, no at-a-glance table, only the cards it has.
  const thin = rs.length < CREATOR_MIN_REVIEWS;
  if (thin && !THIN_ON) return null;
  const { r, row, brand, style, sim, cards } = d;
  // Thin pages also show the older YouTube summaries as cards (oldYouTubeCards), after the checked reviews.
  // A creator with their own page (5+ reviews, lib/thread/reviewers.ts) links there by name; the rest keep the channel link.
  const profiles = await reviewerHrefs();
  const shownFeed = (thin ? [...feed, ...oldYouTubeCards(cards, feed)] : feed).map(x => { const p = profiles.get(x.creator); return p ? { ...x, profile: p.href, avatar: p.avatar } : x; });
  const [tales, shops] = await Promise.all([storiesSite(niche.id) ? racketStories(r.id) : [], PADEL ? padelOffers(slug) : []]);
  // The TL;DR sentence (owner 2026-11-23): the creator page's own line where it has one, else the same line the usual
  // product page shows (racketData: the written "In short" summary, the page content's tagline, the short or list line).
  // A written TL;DR for products whose creator import came without one (db/creators/tldrs.json, 2026-11-23).
  // A laptop staged under another slug keeps its text under that slug (lib/thread/creator-config.ts textSlugs).
  const textKeys = textSlugs(niche.id, slug), siteTldrs = (tldrs as Record<string, Record<string, string>>)[niche.id];
  const written = page.tldr || textKeys.map(k => siteTldrs?.[k]).find(Boolean) || null;
  const tldr = written || (SKIN && d.lead ? playersWord(d.lead, "reviewer") : d.lead) || null;
  // PadelRecs (owner 2026-11-28, "Yes, 2 and 3"): a thin page with 2 reviews shows its written TL;DR (db/creators/tldrs.json),
  // the text only: no +/- points, which need agreement, and never the usual page's fallback line.
  const thinTldr = thin && PADEL && rs.length >= 2 ? written : null;
  // The bar and its counts are the site's own players (lib/thread/site-sentiment.ts, owner 2026-11-22); the creator reviews
  // keep their cards and a praise line ("Praised for spin in 13 reviews").
  // AudioRecs (owner 2026-11-29): its rows' pos/mix/neg come from Reddit and web review sentiment, so the votes bar counts
  // real site votes only (realVotes) and shows from PLAYERS_MIN; under that, the sentiment is said in words, no counts.
  // A tally the owner typed in the Traits tab ("Overall opinions", db/sentiment-tally.ts) shows as it does on the other sites
  // (owner report 2026-12-05: RunningRecs showed 1 vote with 201/72/73 saved); `row` already carries it (threadRows).
  const typed = SWEPT ? (await sentimentOverrides()).has(r.id) : false;
  const real = SWEPT && !typed ? await realVotes(r.id) : null;
  const votes = siteSentiment(real ?? row);
  const auSentiment = SWEPT && row && row.pos + row.mix + row.neg > 0 ? toneOf(row.pos, row.neg, row.pos + row.mix + row.neg) : null;
  const showVotes = !SWEPT || votes.total >= PLAYERS_MIN;
  // AudioRecs: six boxes for this product's kind (wired, IEM, wireless, earbuds), seeded in db/thread/audio-traits.json.
  const aw = AU ? (await (await import("../audio/context")).audioContext()).wire.get(r.id) : undefined;
  const voteGroups = AU ? (aw ? audioCreatorGroupsFor(aw) : []) : creatorVoteGroups(niche.id);
  // Similar paddles (the mock's section 8): the product page's similar list, current models only, filled up to four from the
  // other staged paddles (same shape first). A staged paddle shows its reviews' takes and its lowest price; others their votes.
  const home = await creatorHome(niche.id), staged = home?.paddles ?? {};
  const { all: allRows, rows: rowMap, ctx } = await threadRows();
  // SkinRecs' fit check and tags from its engine, the same inputs as its product page: this product's type only.
  const sk = SKIN ? skinOf(ctx) : null;
  const skinSame = sk ? sk.data.listed.filter(x => x.shape === r.shape && (x.id === r.id || rowMap.get(x.id)?.current)) : [];
  const skinWire = sk ? (await import("../skin/payload")).wireOf(sk, skinSame) : [];
  const skinLinks = Object.fromEntries(skinSame.flatMap(x => { const t = rowMap.get(x.id); return t ? [[x.id, { name: t.name, href: t.href }]] : []; }));
  const skinAttrs = sk?.attrs.get(r.id), tex = skinAttrs?.scores.texture;
  const skinTex = tex && tex.n >= 3 ? (tex.score >= 62 ? "Rich" : tex.score <= 38 ? "Light" : null) : null;
  const bySlug = new Map(allRows.map(x => [x.slug, x]));
  // LaptopRecs' fit check: the laptops of this one's category (padelListData's quick match inputs).
  const ltWire = LT ? ((await padelListData()).laptop ?? []).filter(w => w.category === r.shape && (w.id === r.id || rowMap.get(w.id)?.current !== false)) : [];
  const ltLinks = Object.fromEntries(ltWire.flatMap(w => { const t = rowMap.get(w.id); return t ? [[w.id, { name: t.name, href: t.href }]] : []; }));
  // CoffeeRecs' fit check: the products of this one's category (padelListData's coffee quick match inputs).
  const cfWire = CF ? ((await padelListData()).coffee ?? []).filter(w => w.category === r.shape && (w.id === r.id || rowMap.get(w.id)?.current !== false)) : [];
  const cfLinks = Object.fromEntries(cfWire.flatMap(w => { const t = rowMap.get(w.id); return t ? [[w.id, { name: t.name, href: t.href }]] : []; }));
  // KeyboardRecs' fit check: the products of this one's category, only when this product has match inputs (it is listed).
  const kbAll = KB ? ((await padelListData()).keyboard ?? []).filter(w => w.category === r.shape && (w.id === r.id || rowMap.get(w.id)?.current !== false)) : [];
  const kbWire = kbAll.some(w => w.id === r.id) ? kbAll : [];
  const kbLinks = Object.fromEntries(kbWire.flatMap(w => { const t = rowMap.get(w.id); return t ? [[w.id, { name: t.name, href: t.href }]] : []; }));
  // MonitorRecs' fit check: the same, with the monitors of this one's category.
  const mnAll = MN ? ((await padelListData()).monitor ?? []).filter(w => w.category === r.shape && (w.id === r.id || rowMap.get(w.id)?.current !== false)) : [];
  const mnWire = mnAll.some(w => w.id === r.id) ? mnAll : [];
  const mnLinks = Object.fromEntries(mnWire.flatMap(w => { const t = rowMap.get(w.id); return t ? [[w.id, { name: t.name, href: t.href }]] : []; }));
  // CameraRecs' fit check: the same, with the cameras of this one's category.
  const caAll = CA ? ((await padelListData()).camera ?? []).filter(w => w.category === r.shape && (w.id === r.id || rowMap.get(w.id)?.current !== false)) : [];
  const caWire = caAll.some(w => w.id === r.id) ? caAll : [];
  const caLinks = Object.fromEntries(caWire.flatMap(w => { const t = rowMap.get(w.id); return t ? [[w.id, { name: t.name, href: t.href }]] : []; }));
  // SleepRecs' fit check: the same, with the products of this one's category.
  const slAll = SL ? ((await padelListData()).sleep ?? []).filter(w => w.category === r.shape && (w.id === r.id || rowMap.get(w.id)?.current !== false)) : [];
  const slWire = slAll.some(w => w.id === r.id) ? slAll : [];
  const slLinks = Object.fromEntries(slWire.flatMap(w => { const t = rowMap.get(w.id); return t ? [[w.id, { name: t.name, href: t.href }]] : []; }));
  // FragranceRecs' fit check: the same, with the fragrances sold for the same people, unisex ones included (a unisex one
  // compares with all).
  const frAll = FR ? ((await padelListData()).fragrance ?? []).filter(w => (w.category === r.shape || w.category === "Unisex" || r.shape === "Unisex") && (w.id === r.id || rowMap.get(w.id)?.current !== false)) : [];
  const frWire = frAll.some(w => w.id === r.id) ? frAll : [];
  const frLinks = Object.fromEntries(frWire.flatMap(w => { const t = rowMap.get(w.id); return t ? [[w.id, { name: t.name, href: t.href }]] : []; }));
  const sims = sim.filter(x => x.id !== r.id && x.current !== false);
  for (const s of Object.keys(staged).sort((a, b) => Number(bySlug.get(b)?.shape === r.shape) - Number(bySlug.get(a)?.shape === r.shape))) {
    if (sims.length >= 4) break;
    // Current models only here too (Grok audit 2026-11-24, PickleballRecs; LaptopRecs: current generations).
    const x = bySlug.get(s); if (x && x.id !== r.id && !sims.some(y => y.id === x.id) && (!LT || x.current) && (niche.id !== "pickleball" || x.current !== false)) sims.push(x);
  }
  // Paddle page v3: the paddles the reviews mention lead Similar paddles (the separate "mentioned" box is gone), each with
  // a "Mentioned in N reviews" tag; the product page's similar list fills the rest. Current models only.
  const menN = new Map(mentions(rs, LT ? allRows.filter(x => x.current) : allRows, r.id).map(m => [m.row.id, m.n]));
  const menRows = [...menN.keys()].map(id => allRows.find(x => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x && x.id !== r.id && x.current !== false && (!LT || !!x.current))
    .sort((a, b) => (menN.get(b.id) ?? 0) - (menN.get(a.id) ?? 0));
  const simRows = [...menRows, ...sims.filter(x => !menN.has(x.id))];
  const toSim = (x: (typeof simRows)[number]) => { const p = staged[x.slug];
    return { x, href: !creatorPageOn(niche.id) && creatorPageFor(niche.id, x.slug) ? `${x.href}?view=${CREATOR_VIEW}` : x.href,
      pos: SWEPT ? 0 : x.pos, mix: SWEPT ? 0 : x.mix, neg: SWEPT ? 0 : x.neg, unit: W.people, men: menN.get(x.id) ?? 0,
      price: p?.price ? { label: `from ${usd(p.price.usd)} · check price ↗`, url: p.price.url, rel: p.price.affiliate ? "sponsored nofollow noopener" : "nofollow noopener" } : null }; };
  const similar = simRows.slice(0, 4).map(toSim);
  // "Players on Reddit and forums" (the mock's roundup card): the live page's Reddit summaries for this paddle, as one card in
  // the feed. Never counted as a review (not in N reviews, the table or the sentiment bar). Real short quotes only.
  // Either Reddit box only from REDDIT_MIN_POSTS or more stored posts (Grok audit 2026-11-24: a box built from one post read
  // "Players are split on it", and that one post was about another paddle).
  const redditPosts = ctx ? ctx.data.external.filter(e => e.racketId === r.id && e.sourcePlatform === "Reddit").length : 0;
  const enoughReddit = redditPosts >= REDDIT_MIN_POSTS;
  const reddit = enoughReddit ? cards.filter(c => c.kind === "reddit").slice(0, 6) : [];
  // The written roundup of ALL the paddle's Reddit posts (pilot 2026-11-23, db/creators/reddit-roundups.json), where one exists.
  const siteWraps = (wrapups as Record<string, Record<string, Wrapup>>)[niche.id];
  const wrap = textKeys.map(k => siteWraps?.[k]).find(Boolean) ?? null;
  const rd = enoughReddit ? (roundups as Record<string, Record<string, Roundup>>)[niche.id]?.[slug] ?? null : null;
  const name = shown(row?.name ?? r.name, r.year);
  // The live page's buy link, the same logic (app/thread/rackets/[slug]/page.tsx): the Amazon lookup, the saved listing when
  // the two disagree, else the product's own site. No prices: none are stored yet.
  const live = await amazonButton({ name: r.name, brand: brand?.name }), saved = amazonPhoto(r);
  const amazon = live && saved && live.asin !== (r as { amazonAsin?: string | null }).amazonAsin ? { url: saved.url } : live;
  const site = websiteButton(r);
  const shop = amazon ? { url: amazon.url, rel: "sponsored nofollow noopener", where: "Amazon" }
    : site ? { url: site.url, rel: site.affiliate ? "sponsored nofollow noopener" : "noopener", where: brand?.name ?? "The maker" } : null;
  // Where to buy (the mock's shop list): the price sweep's offers when there are any. The Amazon row uses the site's own
  // tagged link (the same as the live page's Check price); other shops are plain links (no affiliate deals yet).
  const offers = (page.prices?.offers ?? []).map(o => o.shop === "Amazon" && shop?.where === "Amazon" ? { ...o, url: shop.url } : o);
  const low = lowestOffer(offers);
  const relOf = (aff: boolean) => aff ? "sponsored nofollow noopener" : "nofollow noopener";
  // The one filled Check price button (README rule) goes to a lowest in-stock shop; without prices, to the live page's link.
  // On a tie for the lowest price the button goes to Amazon, or another affiliate link (owner 2026-11-23: until the other
  // shops have affiliate codes); otherwise the first shop at that price.
  // SkinRecs and PickleballRecs (owner 2026-11-25): Amazon is the site's only affiliate, so its button always leads, whatever
  // the other shops charge: Amazon's own in-stock offer when the sweep has one, else the Amazon link (the product, or a search
  // for its name). The other shops stay listed under it.
  const amazonFirst = (SKIN || niche.id === "pickleball") && shop?.where === "Amazon";
  const top = amazonFirst ? offers.find(o => o.shop === "Amazon" && o.inStock) ?? null
    : low ? low.shops.find(o => o.shop === "Amazon" || o.affiliate) ?? low.shops[0]! : null;
  const cta = top ? { url: top.url, rel: relOf(top.affiliate || top.shop === "Amazon") } : shop;
  const ctaText = top ? `${shortShop(top.shop)} ›` : (SKIN || amazonFirst) && shop ? `${shop.where} ›` : "Check price ↗";
  const how = howItPlays(rs, howMinFor(niche.id)), agree = agreeChips(rs);
  // The at-a-glance table (owner 2026-11-23): reviewer, take and the short key point only, in the reviews' own order.
  const glance = rs;
  const gRow = (x: (typeof rs)[number]) => <a key={x.id} className={`thc-g-row${CONFIGS ? " cfg" : ""}`} href={`#cr-${x.id}`}>
    <span className="thc-g-who"><Avatar name={x.creator} kind={x.kind} size="sm"/><span><strong>{x.creator}</strong>
      <span>{`${platform(x)} · ${langCode(x.lang)}`}{x.score && ` · ${scoreText(x.score)}`}</span></span></span>
    <span className={`thc-take sm ${x.stance}`}>{STANCE_LABEL[x.stance]}</span>
    {CONFIGS && <span className="cfg-l">{configCell(x.config)}</span>}
    <span className="kp">{keyPoint(x)}</span>
  </a>;
  const ld = { "@context": "https://schema.org", "@graph": [crumbs([{ name: catalogLabel, path: catalogPath },
    ...(brand ? [{ name: brand.name, path: `/brands/${brand.slug}` }] : []), { name: r.name, path: productHref(r) }])] };
  const pic = row?.pic ?? null;
  // The sticky bar's price and button: the head's own (padel's first in-stock shop, else the lowest price and the CTA).
  const padelTop = shops.find(o => o.inStock) ?? null;
  const stick = shops.length > 0 ? padelTop ? { price: padelTop.price, word: "from", cta: { url: padelTop.href, rel: padelTop.rel, text: `${padelTop.short} ›` } } : null
    : cta ? { price: low ? usd(low.price) : null, word: "lowest", cta: { url: cta.url, rel: cta.rel, text: ctaText } } : null;
  // The review sources line ("11 YouTube reviews · 5 blog reviews · 2 TikToks"), from the counted reviews.
  const srcN = { youtube: rs.filter(x => x.kind === "youtube").length, blog: rs.filter(x => x.kind === "blog").length, tiktok: rs.filter(x => x.kind === "tiktok").length };

  // The Hybrid v19 head (owner "exactly this mockup", 2026-11-22): tags, the TL;DR with one + and one - point, the praise
  // pill, the site's own vote bar; the fit check and a small Where to buy on the right.
  // The level tag from the catalogue's "best for" line: its first part, "intermediate → advanced" as "Intermediate to advanced".
  // PickleballRecs (Grok audit 2026-11-24): the style tag agrees with this page's creator reviews or is left out
  // (lib/thread/style-tag.ts), and the level tag shows a level only, never "Control players".
  const PB = niche.id === "pickleball";
  const shownStyle = PB ? styleTag(style, reviewerLean(attrSummary(rs, "power" as AttrKey), attrSummary(rs, "control" as AttrKey)),
    voteLean(traitGroup(await traitCounts(), r.id, "plays_like"))) : style;
  const level = PB ? levelTag(row?.best) : row?.best?.split(",")[0]?.replace(/\s*(→|->)\s*/g, " to ").trim() ?? null;
  const tags = (SKIN ? [r.shape, skinAttrs?.facts.fragrance_free === "free" ? "Fragrance free" : null, skinTex ? `${skinTex} texture` : null]
    : PLAIN || LT || CF || KB || MN || CA || SL || FR || AU ? [r.shape]
    : [shownStyle ? STYLE_WORD[shownStyle] : null, row?.feel ? `${row.feel} feel` : null, level ? `${level[0]!.toUpperCase()}${level.slice(1)}` : null]).filter((x): x is string => !!x);
  // The catalogue's specs as a plain grey line under the tags (owner 2026-11-24, padel and pickleball).
  const specs = specPills(niche.id, r);
  // Two + points and one - point (owner 2026-11-22), the likes and concerns backed by 2+ reviews.
  const plus = agree.likes.slice(0, 2), minus = agree.concerns[0] ?? null;
  // Up to 3 shops (SkinRecs 4, owner 2026-11-23: "show few stores") in the price box.
  const n = stanceCounts(rs), buy = offers.filter(o => o.inStock).slice(0, SKIN ? 4 : 3);
  // The button's own shop is left out of the list under it; "In stock at N shops" still counts it.
  const listed = buy.filter(o => !(top && o.url === top.url));
  // Amazon's price carries its "as of" time (Amazon's rule), from the daily price job.
  const amzRow = buy.find(o => o.shop === "Amazon" && o.checkedAt);
  const amazonAsOf = amzRow ? new Date(amzRow.checkedAt!).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }) : null;

  // LaptopRecs: only current models are named or linked (older generations never list, lib/thread/laptop-lines.ts).
  const listRows = LT ? allRows.filter(x => x.current) : allRows;
  // Paddle mentions as links in the review cards (owner 2026-11-23): the catalogue's unique names, only the ones these
  // reviews use (and this paddle's own, which claims its text but never links) go to the browser.
  // PadelRecs (owner 2026-11-24): one catalogue row per model year, so names resolve by this racket's season first
  // (lib/thread/mention-years.ts, db/creators/padel-mentions.json); the TL;DR and In more detail link too.
  const yc = PADEL ? yearContext(allRows, slug, r.year ?? new Date().getUTCFullYear(), padelMentions as unknown as MentionYears) : null;
  const mxAll = yc ? [...mentionIndex(yc.rows, yc.extra, allRows), ...selfRefKeys(allRows.find(x => x.slug === slug)!, selfFamily(allRows, slug, padelMentions as unknown as MentionYears))] : mentionIndex(listRows, (aliases as unknown as Record<string, MentionAliases>)[niche.id] ?? {});
  const mxIds = namedIds([...feed.flatMap(x => [x.summary, x.more, x.compared]), ...(yc ? [tldr, ...(wrap?.paras ?? [])] : [])], mxAll, r.id);
  const mxIndex = mxAll.filter(k => k.id === r.id || mxIds.includes(k.id));
  const mxTargets: Record<string, MentionTarget> = Object.fromEntries(mxIds.flatMap(id => { const x = allRows.find(y => y.id === id); if (!x) return [];
    const votes = x.pos + x.mix + x.neg;
    return [[id, { id, slug: x.slug, name: shown(x.name, x.year), href: th(x.href), pic: x.pic ?? null, loved: !SWEPT && votes ? Math.round(100 * x.pos / votes) : null, votes: SWEPT ? 0 : votes,
      price: staged[x.slug]?.price?.usd ?? null }]]; }));
  const mxProps = { index: mxIndex, targets: mxTargets, selfId: r.id, selfSlug: slug, unit: W.people, noun: niche.words.one };

  // Paddle page v13 (owner handoff 2026-11-28): PickleballRecs products with 5+ reviews (lib/thread/sites.ts PADDLE_V13).
  const v13 = !thin && paddleV13On(niche.id, rs.length);
  // The Reddit stance: one value for the sources line and At a glance alike (PM 2026-11-28). A word only, never a count or a % (owner 2026-11-28).
  // From the takes of all the paddle's stored Reddit posts (the summary's +/- tags are topics, not a balance).
  const rdAll = enoughReddit ? cards.filter(c => c.kind === "reddit") : [];
  const rdTone = (rd || reddit.length > 0) && rdAll.length > 0 ? toneOf(rdAll.filter(c => c.verdict === "positive").length, rdAll.filter(c => c.verdict === "negative").length, rdAll.length) : null;
  // The Reddit one-liner, shown once, in The short version (PM 2026-11-28: Reddit said the same thing three times).
  const rdLine = rd?.headline ?? (rdTone ? `${W.People} ${rdTone.k === "pos" ? "mostly like it" : rdTone.k === "neg" ? "mostly have doubts" : "are split on it"}.` : null);
  // Often compared to: the paddles the reviews mention (Similar's lead rows), with the reviews' own comparison line where
  // db/creators/compare-lines.json has one, never a price comparison. No mentions, no section.
  const cmpOf = (compareLines as Record<string, Record<string, Record<string, { line: string }>>>)[niche.id]?.[slug] ?? {};
  // Three paddles (owner 2026-11-28): the ones the reviews mention, then the closest with a +/- line, then the rest. Each
  // with the reviews' own comparison line where one is stored, and what the reviews praise it for more and less.
  const selfHome = staged[slug];
  const cmpAll = simRows.map(toSim).map(x => { const l = cmpOf[x.x.slug]?.line ?? null, o = staged[x.x.slug];
    return { ...x, line: l && !PRICE_WORDS.test(l) ? l : null, ...(o && selfHome ? contrast(o, selfHome) : { plus: null, minus: null }) }; });
  const compared = [...cmpAll.filter(x => x.men > 0), ...cmpAll.filter(x => x.men === 0 && (x.plus || x.minus || x.line)), ...cmpAll.filter(x => x.men === 0 && !x.plus && !x.minus && !x.line)].slice(0, 3);
  // What they agree on: only products with per-point tags (db/creators/review-points.json, none yet, so hidden).
  // "Also worth knowing" (owner 2026-11-28): written with the row sentences, from review themes outside the rows; none, no row.
  const pointsAlso = (reviewPoints as Record<string, Record<string, { also?: string }>>)[niche.id]?.[slug]?.also || null;
  const points = ((reviewPoints as Record<string, Record<string, { points: AgreePoint[] }>>)[niche.id]?.[slug]?.points ?? [])
    .map(p => ({ ...p, reviews: p.reviews.filter(x => rs.some(y => y.id === x.review_id)) })).filter(p => p.reviews.length >= POINT_MIN);
  // Players per point: the vote boxes' own counts (traitGroup: stored and admin-set counts plus live votes; owner 2026-11-28),
  // shown as all three options, never one option's share (lib/thread/agree-grade.ts playersLean).
  const tc = points.length ? await traitCounts() : null;
  const pointVotes: Record<string, Record<string, number>> = Object.fromEntries(points.flatMap(p => { const pv = POINT_VOTES[p.key];
    // AudioRecs (owner 2026-11-29): the players' share counts real site votes only, never the review-based prefill.
    return pv && tc ? [[p.key, AU ? liveVotes(tc, r.id, pv.key) : traitGroup(tc, r.id, pv.key)]] : []; }));
  const srcIcons = <span className="v13-ics" aria-hidden="true">{srcN.youtube > 0 && <span className="yt"/>}{srcN.tiktok > 0 && <span className="tt">♪</span>}{srcN.blog > 0 && <span className="bl">B</span>}</span>;
  // At a glance (v13), copied from the mock (owner 2026-11-28): the expert lists, Reddit (lists first, owner 2026-11-28), then each reviewer; a round avatar
  // (r/, ★, the reviewer's photo or initials), the name over its source, the take pill, then the one line. Zebra rows.
  const ini = (n: string) => n.replace(/^the\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("");
  const xpTop = listPicks.some(p => badgeOf(p).tone === "top"), xpPlace = listPicks.map(p => badgeOf(p).text).find(t => /^#\d+$/.test(t));
  const xpTake = xpTop ? "Top pick" : xpPlace ? `${xpPlace} pick` : "Picked";
  // Only the two strongest picks (owner 2026-11-28: a long list of lists was messy), then how many more.
  const xpTwo = listPicks.slice(0, 2).map(p => `${p.label ?? `#${p.position}`} at ${p.l.outlet}`), xpMore = listPicks.length - xpTwo.length;
  const xpLine = xpMore > 0 ? `${xpTwo.join(", ")}, and ${plural(xpMore, "more list")}.` : `${xpTwo.join(", ")}.`;
  const gRow13 = (key: string, href: string, av: ReactNode, name: string, src: string, take: string, tone: string, line: string | null) =>
    <a key={key} className="v13-gr" href={href}><span className="who">{av}<span className="nm"><strong>{name}</strong><span>{src}</span></span></span>
      <span className={`tk ${tone}`}>{take}</span><span className="pt">{line}</span></a>;
  const g13 = [
    ...(listPicks.length > 0 ? [gRow13("xp", "#expert-lists", <span className="av xp" aria-hidden="true">★</span>, "Expert lists", plural(listPicks.length, "list"), xpTake, "pos", xpLine)] : []),
    ...(rdTone ? [gRow13("rd", "#reddit-card", <span className="av rd" aria-hidden="true">r/</span>, "Reddit and forums", `Summary of ${W.person} posts`, rdTone.word, rdTone.k, rdLine)] : []),
    ...rs.map((x, i) => { const pic = profiles.get(x.creator)?.avatar ?? null;
      return gRow13(x.id, `#cr-${x.id}`, pic ? <img className="av" src={pic} alt="" width={28} height={28} loading="lazy"/>
        : <span className={`av ${i === 0 && x.stance === "pos" ? "y" : x.stance}`} aria-hidden="true">{ini(x.creator)}</span>,
        x.creator, `${platform(x)} · ${langCode(x.lang)}`, STANCE_LABEL[x.stance], x.stance, keyPoint(x)); })];
  // The cards under At a glance never repeat its line (PM correction 2026-11-28): a quote or box that is the key point is
  // left out, and so is a summary's first sentence when it is the key point; the card keeps its quote and fuller summary.
  const v13Feed = v13 ? shownFeed.map(x => { const kp = norm(keyPoint(x)); if (!kp) return x;
    const [first, ...rest] = x.summary.split(/(?<=[.!?]["”’)]*)\s+(?=\S)/);
    return { ...x, quote: x.quote && norm(x.quote) === kp ? null : x.quote, stood: x.stood && norm(x.stood) === kp ? null : x.stood,
      trade: x.trade && norm(x.trade) === kp ? null : x.trade, summary: rest.length && norm(first ?? "") === kp ? rest.join(" ") : x.summary }; }) : shownFeed;
  const voteBox = <section id="vote" className="thc-box1 thc-vote">
    <PollCard id={r.id} reviews={real ? { positive: real.pos, mixed: real.mix, negative: real.neg } : { positive: row?.pos ?? 0, mixed: row?.mix ?? 0, negative: row?.neg ?? 0 }} question={SKIN ? "Tried it? Vote and rate it." : LT || CF || KB || MN || CA || SL || FR || AU ? `${W.usedIt} Vote and rate it.` : "Played it? Vote and rate it."} countLine/>
    {voteGroups.length > 0 && <TraitVotes id={r.id} seed={traitSeed(niche.id, r.id)} groups={voteGroups} title={W.traitsTitle} tieNone {...(SKIN ? { of: d.judged } : {})}/>}
    {VOTE_SOURCE_NOTE[niche.id] && <p className="thc-vote-note">{VOTE_SOURCE_NOTE[niche.id]}</p>}
  </section>;
  const redditCard = rd ? <div id="reddit-card" className="v13-anchor"><RedditBox rd={rd} noHead/></div>
    : reddit.length > 0 ? <div id="reddit-card" className="v13-anchor"><RedditRoundup items={reddit}/></div> : null;

  // The energy page pilot (owner 2026-11-29, app/thread/energy-page.tsx): the pilot paddles only, the same data laid out bolder.
  // No header line where the black Short version bar has a headline, and the vote total only in the header and the built-on
  // box (owner OK 2026-11-29: the same takeaway and the same 409 showed too many times).
  // PickleballRecs v4 (owner handoff "pickleballrecs-handoff 2", 03 Paddle page, 2026-12-04): one calm column of white cards.
  // The head with the price box, Is it right for me?, The bottom line (the written wrap-up, the agreed +/- points, four
  // stat boxes), What each source found (one row per source that opens to its full summary), the vote boxes, Often
  // compared to, the discussion. The same data as v13; only the layout changes. Sites in lib/thread/sites.ts V4_SITES.
  // Each site's own fit check (skin type, coffee, laptop …); undefined = the racket sports' level and style check (CompactFit),
  // null = none (running, audio, the plain sites). Shared by the v4 and v13 layouts.
  const siteFit: ReactNode | undefined = SKIN ? (low ? <SkinCompactFit id={r.id} wire={skinWire} links={skinLinks}/> : null)
    : PLAIN || AU || RN ? null : LT ? (ltWire.length > 0 ? <LaptopFitCard id={r.id} wire={ltWire} links={ltLinks} compact/> : null)
    : CF ? (cfWire.length > 0 ? <CoffeeFitCard id={r.id} wire={cfWire} links={cfLinks} compact/> : null)
    : KB ? (kbWire.length > 0 ? <KeyboardFitCard id={r.id} wire={kbWire} links={kbLinks} compact/> : null)
    : MN ? (mnWire.length > 0 ? <MonitorFitCard id={r.id} wire={mnWire} links={mnLinks} compact/> : null)
    : CA ? (caWire.length > 0 ? <CameraFitCard id={r.id} wire={caWire} links={caLinks} compact/> : null)
    : SL ? (slWire.length > 0 ? <SleepFitCard id={r.id} wire={slWire} links={slLinks} compact/> : null)
    : FR ? (frWire.length > 0 ? <FragranceFitCard id={r.id} wire={frWire} links={frLinks} compact/> : null) : undefined;
  // The racket sports' words on the v4 vote card ("How players say it plays"); other sites ask how it works for people.
  // SimRacingRecs is gear, not a racket sport: "How racers rate it", "Tried it?".
  const SPORT4 = siteFit === undefined && niche.id !== "simracing";
  if (v13 && v4Site(niche.id)) {
    const tc4 = await traitCounts(), groups4 = traitGroupsFor(niche.id);
    // "Players pick it for" and "Most popular with": the top option of the style and level votes, from PLAYERS_MIN votes.
    const topOf = (key: string) => { const g = traitGroup(tc4, r.id, key), opts = groups4.find(x => x.key === key)?.options ?? [];
      const total = Object.values(g).reduce((a, b) => a + b, 0); if (total < PLAYERS_MIN) return null;
      const [k, v] = Object.entries(g).sort((a, b) => b[1] - a[1])[0] ?? [];
      const label = opts.find(([o]) => o === k)?.[1]; return k && label && v ? { label, n: v, total } : null; };
    const pick4 = topOf("plays_like"), lvl4 = topOf("level");
    const lvlWord = lvl4 ? (lvl4.label === "Beginner" ? "Beginners" : `${lvl4.label} ${W.people}`) : null;
    // The vote card's one-line read: "Most players call it a control paddle and it's most popular with beginners." "Most" only
    // when the top style holds over half the style votes; otherwise "Players most often call it".
    const styleBit = pick4 && <>{pick4.n * 2 > pick4.total ? `Most ${W.people} call it ` : `${W.People} most often call it `}<strong>{`${/^[aeiou]/i.test(pick4.label) ? "an" : "a"} ${pick4.label.toLowerCase()} ${niche.words.one}`}</strong></>;
    const lvlBit = lvlWord && <strong>{`most popular with ${lvlWord.toLowerCase()}`}</strong>;
    const voteSum = styleBit || lvlBit ? <>{styleBit}{styleBit && lvlBit ? <>{" and it's "}{lvlBit}</> : lvlBit ? <>{"It's "}{lvlBit}</> : null}{". See the full split below."}</> : null;
    // The bottom line: the written wrap-up with its first highlight as the one yellow marker, else the TL;DR.
    const bl = wrap?.paras?.[0] ?? (wrap?.blocks?.length ? wrap.blocks.map(b => b.text).join(" ") : tldr);
    const blMark = wrap?.highlights?.find(h => h.tone === "pos")?.text ?? wrap?.highlights?.[0]?.text ?? null;
    const pros = agree.likes.slice(0, 4), cons = agree.concerns.slice(0, 3);
    const srcLine = [srcN.youtube ? plural(srcN.youtube, "video") : null, srcN.tiktok ? plural(srcN.tiktok, "TikTok") : null, srcN.blog ? plural(srcN.blog, "blog") : null].filter(Boolean).join(" · ");
    const byId = new Map(v13Feed.map(x => [x.id, x]));
    // The Reddit row starts open (owner 2026-12-05); the reviewer rows start closed.
    const row4 = (key: string, av: ReactNode, nm: string, sub: string, take: string, tone: string, line: string | null, body: ReactNode) =>
      <details key={key} className="v4-src" open={key === "rd" || undefined}><summary><span className="who">{av}<span className="nm"><strong>{nm}</strong><span>{sub}</span></span></span>
        <span className={`tk ${tone}`}>{take}</span><span className="ln">{line}</span><span className="pm" aria-hidden="true"/></summary>
        <div className="v4-src-b">{body}</div></details>;
    const rows4 = [
      ...(listPicks.length > 0 ? [row4("xp", <span className="av xp" aria-hidden="true">★</span>, "Expert lists", plural(listPicks.length, "list"), xpTake, "pos", xpLine, <ExpertPicks picks={listPicks}/>)] : []),
      ...(rdTone && redditCard ? [row4("rd", <span className="av rd" aria-hidden="true">r/</span>, "Reddit and forums", `Summary of ${W.person} posts`, rdTone.word, rdTone.k, rdLine, redditCard)] : []),
      ...rs.map((x, i) => { const pic = profiles.get(x.creator)?.avatar ?? null, card = byId.get(x.id);
        return row4(x.id, pic ? <img className="av" src={pic} alt="" width={32} height={32} loading="lazy"/>
          : <span className={`av ${i === 0 && x.stance === "pos" ? "y" : x.stance}`} aria-hidden="true">{ini(x.creator)}</span>,
          x.creator, [platform(x), dayLabel(x.date)].filter(Boolean).join(" · "), STANCE_LABEL[x.stance], x.stance, keyPoint(x), card ? <SourceCard x={card}/> : null); })];
    const stat = (cap: string, big: string, sub: string | null, bar: ReactNode) => <div className="v4-stat"><span className="cap">{cap}</span><strong>{big}</strong>{bar}{sub && <span className="sub">{sub}</span>}</div>;
    const one = (n0: number, t: number, tone = "pos") => <span className="v4-bar1" aria-hidden="true"><i className={tone} style={{ width: `${Math.round((100 * n0) / Math.max(1, t))}%` }}/></span>;
    return <Shell active="rackets">
      <JsonLd data={ld}/>
      <div className="thc v4p">
        <nav className="v4p-crumbs" aria-label="Breadcrumb"><a href={th(catalogPath)}>{catalogLabel}</a>{brand && <>{" / "}<a href={th(`/brands/${brand.slug}`)}>{brand.name}</a></>}{" / "}<span>{stripBrand(name, brand?.name)}</span></nav>
        <header id="thc-top" className="v4p-card v4p-head">
          <div className="v4p-photo">{pic ? <img src={pic} alt={name}/> : <span className="th-ph" aria-hidden="true"/>}</div>
          <div className="v4p-main">
            <span className="v4p-meta">{[brand?.name, shownStyle ? STYLE_WORD[shownStyle] : null, ...specs.slice(0, 2)].filter(Boolean).join(" · ")}</span>
            <h1>{name}</h1>
            {tldr && <p className="v4p-tldr">{tldr.split(/(?<=[.!?])\s+(?=[A-Z])/)[0]}</p>}
            {row?.newer && <span className="v4p-newer">{"Previous model. Replaced by the "}<a href={th(row.newer.href)}>{withoutYear(row.newer.name)}</a>{"."}</span>}
            {showVotes && <div className="v4p-votes">
              <span className="h">{votes.total > 0 ? <><strong>{`${votes.pos.toLocaleString("en-US")} loved`}</strong>{` · ${votes.total.toLocaleString("en-US")} ${W.person} ${votes.total === 1 ? "vote" : "votes"}`}</> : <strong>No votes yet</strong>}<a href="#vote">Vote</a></span>
              {votes.total > 0 && <span className="bar" aria-hidden="true">{KEYS.map(k => votes[k] > 0 && <i key={k} className={k} style={{ flex: votes[k] }}/>)}</span>}
              <span className="cnt">{[votes.total > 0 ? `${votes.mix.toLocaleString("en-US")} mixed · ${votes.neg.toLocaleString("en-US")} not for me` : null, `plus ${rs.length} video and blog ${rs.length === 1 ? "review" : "reviews"}`].filter(Boolean).join(" · ")}</span>
            </div>}
          </div>
          {(cta || buy.length > 0) && <section id="buy" className="v4p-buy">
            {low && <span className="p"><strong>{usd(low.price)}</strong><span>{`lowest of ${plural(buy.length, "shop")}`}</span></span>}
            {cta && <a className="v4p-cta" href={cta.url} target="_blank" rel={cta.rel}>{`Check price on ${top ? shortShop(top.shop) : shop?.where ?? "the shop"} ↗`}</a>}
            {(cta?.rel.includes("sponsored") || buy.some(o => o.affiliate || o.shop === "Amazon")) && <span className="note">{`Affiliate link. ${niche.site.name} may earn a small commission; it never changes what ${W.people} say. `}<a href={th("/affiliate-disclosure")}>Learn more</a></span>}
            {listed.length > 0 && <details className="v4p-shops"><summary>{`Show ${plural(listed.length, "other shop")}`}</summary>
              {listed.map(o => <span key={o.shop} className="row"><span className="nm" title={o.shop}>{shortShop(o.shop)}</span><strong>{usd(o.price)}</strong>
                <a href={o.url} target="_blank" rel={relOf(o.affiliate)}>check ↗</a></span>)}
              {page.prices && <span className="note">{`Checked ${shortDay(page.prices.checked)}.${amazonAsOf ? ` Amazon price as of ${amazonAsOf} UTC.` : ""}`}</span>}</details>}
          </section>}
        </header>
        {stick && <StickyPrice name={name} pic={pic} price={stick.price} priceWord={stick.word} cta={stick.cta}/>}

        <section className="v4p-card v4p-bl" aria-label="The bottom line">
          <span className="v4p-cap">The bottom line</span>
          {bl && <p className="v4p-bl-t">{blMark ? markAll(bl, [blMark]) : bl}</p>}
          {(pros.length > 0 || cons.length > 0) && <div className="v4p-chips">{pros.map(t => <span key={t} className="pos">{`+ ${t}`}</span>)}{cons.map(t => <span key={t} className="neg">{`− ${t}`}</span>)}</div>}
          <div className="v4p-stats">
            {stat(`Reviewers · ${rs.length}`, `${n.pos} of ${rs.length} loved`, srcLine, one(n.pos, rs.length))}
            {/* Reddit & forums has no counts on the page (owner rule), so its bar is illustrative (owner 2026-12-05): a fixed
                green / yellow / red split for the tone word, mostly green for "mostly positive". */}
            {rdTone && stat("Reddit & forums", rdTone.word, `Summary of ${W.person} posts`, <span className={`v4-tbar ${rdTone.k}`} aria-hidden="true"><i className="p"/><i className="m"/><i className="n"/></span>)}
            {pick4 && stat(`${W.People} pick it for`, pick4.label, `${pick4.n.toLocaleString("en-US")} of ${pick4.total.toLocaleString("en-US")} votes`, one(pick4.n, pick4.total))}
            {lvl4 && lvlWord && stat("Most popular with", lvlWord, `${lvl4.n.toLocaleString("en-US")} of ${lvl4.total.toLocaleString("en-US")} level votes`, one(lvl4.n, lvl4.total))}
          </div>
          {/* Is it right for me? closes The bottom line (owner 2026-12-05), not a card of its own. */}
          {siteFit !== undefined ? siteFit && <div className="v4p-sitefit">{siteFit}</div> : <CompactFit id={r.id} title="Is it right for me?" sub="Pick your level and what you want." v4/>}
        </section>

        <MentionsProvider {...mxProps}>
          <VideoProvider><GlanceTable className="v4p-card v4p-srcs" title="What each source found"
            sub={`${plural(rs.length, "reviewer")}${rdTone && redditCard ? " + Reddit & forums" : ""} · tap a row for more`} head={null} rows={rows4} first={4} step={10} boxed/></VideoProvider>
        </MentionsProvider>

        {/* How players say it plays (owner 2026-12-05 look): heading and tap note, a one-line read of the style and level votes,
            the three chips with bare counts, then the vote boxes with a full-width track and the top option's bar in green. */}
        <section id="vote" className="v4p-card v4p-vote">
          <div className="v4p-h"><h2>{SPORT4 ? `How ${W.people} say it plays` : `How ${W.people} rate it`}</h2><span>{SPORT4 ? "Played it? Tap to add your vote" : "Tried it? Tap to add your vote"}</span></div>
          {voteSum && <p className="v4p-vote-sum">{voteSum}</p>}
          <PollCard id={r.id} reviews={real ? { positive: real.pos, mixed: real.mix, negative: real.neg } : { positive: row?.pos ?? 0, mixed: row?.mix ?? 0, negative: row?.neg ?? 0 }} question="" countLine plain/>
          {voteGroups.length > 0 && <TraitVotes id={r.id} seed={traitSeed(niche.id, r.id)} groups={voteGroups} title={W.traitsTitle} tieNone full/>}
        </section>

        {compared.length > 0 && <section className="v4p-card v4p-cmp">
          <div className="v4p-h"><h2>Often compared to</h2><span>{`${niche.words.Many} reviewers held up against this one`}</span></div>
          <div className="v4p-cmp-g">{compared.map(({ x, href, line, plus: pl, minus: mi }) => <a key={x.id} className="v4p-cc" href={th(href)}>
            <span className="pic">{x.pic ? <img src={x.pic} alt="" loading="lazy"/> : null}</span>
            <span className="b"><strong>{shown(x.name, x.year)}</strong>
              {pl && <span className="pos">{`+ ${pl}`}</span>}{mi && <span className="neg">{`− ${mi}`}</span>}
              {!pl && !mi && line && <span className="ln">{line}</span>}</span>
          </a>)}</div>
        </section>}

        <div className="v4p-card v4p-talk">{talk}</div>
      </div>
    </Shell>;
  }

  if (v13 && energyOn(niche.id, slug)) {
    const vgs = traitGroupsFor(niche.id);
    const eRows: EnergyRow[] = points.flatMap(p => {
      const split = { pos: p.reviews.filter(x => x.stance === "pos").length, mix: p.reviews.filter(x => x.stance === "mix").length,
        neg: p.reviews.filter(x => x.stance === "neg").length }, g = reviewerGrade(split);
      if (!g) return [];
      const others = points.filter(x => x.key !== p.key).map(x => POINT_WORDS[x.key]).filter((x): x is RegExp => !!x);
      const line = p.sentence ? markAll(p.sentence, p.mark ? [p.mark] : autoMark(p.sentence, p.reviews.filter(x => x.stance === g.side || g.side === "mix").map(x => x.evidence), p.label))
        : pickLine(p.line, p.reviews.filter(x => g.side === "mix" || x.stance === g.side).map(x => x.evidence), others);
      const pv = POINT_VOTES[p.key], vg = pv ? vgs.find(v => v.key === pv.key) : undefined;
      const lean = pv && vg && pointVotes[p.key] ? playersLean(pointVotes[p.key]!, vg.options, pv.good) : null;
      return [{ key: p.key, label: p.label, grade: g, split, line, lean, apart: lean ? disagreement(g.side, lean.side) : null,
        first: (p.reviews.find(x => x.stance === g.side) ?? p.reviews[0])?.review_id ?? null }]; });
    // The name without the brand (shown above it) and with its core thickness as the tag ("Coral Pro" + "16mm").
    const bare = stripBrand(name, brand?.name);
    const tm = /\s(\d{1,2}(?:\.\d+)?\s?mm)\b/i.exec(bare), core = specs.find(s => /\bmm\b/.test(s));
    const thick = (tm?.[1] ?? core?.match(/\d{1,2}(?:\.\d+)?\s?mm/i)?.[0] ?? null)?.replace(/\s/g, "").toUpperCase() ?? null;
    const title = tm ? bare.replace(tm[0], "").trim() : bare;
    const rvTone = toneOf(n.pos, n.neg, rs.length);
    const best = picks[0], bb = best ? badgeOf(best) : null;
    const ePicks: EnergyPick[] = picks.slice(0, 4).map(p => ({ key: p.l.url + p.list, badge: badgeOf(p).text, outlet: p.l.outlet, list: p.label ?? p.l.title,
      reason: p.reason ?? null, url: p.l.url, watch: p.l.platform === "youtube" }));
    const price = shops.length > 0 ? <V13ShopBox offers={shops}/> : (cta || buy.length > 0) ? <section id="buy" className="en-price">
      <span className="en-cap">LOWEST PRICE TODAY</span>
      {low && <strong className="en-price-p">{usd(low.price)}</strong>}
      {low && <span className="en-price-s">{`Lowest of ${plural(buy.length, "shop")}${page.prices ? ` · checked ${shortDay(page.prices.checked)}` : ""}`}</span>}
      {cta && <a className="en-cta" href={cta.url} target="_blank" rel={cta.rel}>{`Check price at ${top ? shortShop(top.shop) : shop?.where ?? "the shop"} ›`}</a>}
      {listed.length > 0 && <details className="en-shops"><summary>{`Show ${plural(listed.length, "other shop")} ▾`}</summary>
        {listed.map(o => <span key={o.shop} className="row"><span className="nm" title={o.shop}>{shortShop(o.shop)}</span><strong>{usd(o.price)}</strong>
          <a href={o.url} target="_blank" rel={relOf(o.affiliate)}>check ↗</a></span>)}
        {amazonAsOf && <span className="en-note">{`Amazon price as of ${amazonAsOf} UTC.`}</span>}</details>}
      {(cta?.rel.includes("sponsored") || buy.some(o => o.affiliate || o.shop === "Amazon")) && <span className="en-note">{`Affiliate link: ${niche.site.name} may earn a small commission. `}<a href={th("/affiliate-disclosure")}>Learn more</a></span>}
    </section> : null;
    const built = [{ v: srcN.youtube, l: srcN.youtube === 1 ? "YouTube review" : "YouTube reviews" }, { v: srcN.tiktok, l: srcN.tiktok === 1 ? "TikTok" : "TikToks" },
      { v: srcN.blog, l: srcN.blog === 1 ? "blog review" : "blog reviews" }, { v: picks.length, l: picks.length === 1 ? "expert list" : "expert lists" },
      { v: showVotes ? votes.total : 0, l: `${W.person} ${votes.total === 1 ? "vote" : "votes"}` }].filter(x => x.v > 0) as { v: number | null; l: string }[];
    if (rdTone) built.splice(Math.min(3, built.length), 0, { v: null, l: "Reddit and forums" });
    return <Shell active="rackets">
      <JsonLd data={ld}/>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&display=swap" precedence="default"/>
      <div className="thc thc-v19 thc-en">
        <EnergyPage brand={brand?.name ?? null} title={title} thick={thick} alt={name} pic={pic} tldr={!wrap?.headline && tldr ? tldr.split(/(?<=[.!?])\s+(?=[A-Z])/)[0]! : null}
          tags={[...(shownStyle ? [{ t: STYLE_WORD[shownStyle], on: true }] : []), ...specs.map(t => ({ t }))]}
          badge={best && bb ? (/^#\d+$/.test(bb.text) ? `${bb.text} IN AN EXPERT LIST` : `EXPERT ${bb.text.toUpperCase()}`) : null}
          newer={row?.newer ? <span className="en-newer">{"Previous model. Replaced by the "}<a href={th(row.newer.href)}>{withoutYear(row.newer.name)}</a>{"."}</span> : null}
          votes={votes} playersMin={PLAYERS_MIN} person={W.person} people={W.People}
          reviews={{ ...n, total: rs.length, word: rvTone.k === "pos" ? (n.pos === rs.length ? "All loved it" : "Mostly loved") : rvTone.k === "neg" ? "Mostly not for them" : "Mixed" }}
          price={price} built={built} howHref={th("/how-we-make-these")}
          headline={wrap?.headline ?? null} also={pointsAlso}
          rows={eRows}
          fit={<CompactFit id={r.id} title="Is it right for me?" sub="Pick your level and what you want to see your match" energy/>}
          compared={compared.map(({ x, href, men, line, plus: pl, minus: mi }) => ({ key: x.id, href: th(href), pic: x.pic ?? null, brand: (x as { brand?: string | null }).brand || null, name: stripBrand(shown(x.name, x.year), (x as { brand?: string | null }).brand), men, plus: pl, minus: mi, line }))}
          more={simRows.filter(x => !compared.some(c => c.x.id === x.id)).slice(0, 8).map(x => { const t = x.pos + x.mix + x.neg, p = staged[x.slug]?.price;
            return { key: x.id, href: th(toSim(x).href), pic: x.pic ?? null, brand: (x as { brand?: string | null }).brand || null,
              name: stripBrand(shown(x.name, x.year), (x as { brand?: string | null }).brand), line: x.line ?? (x.best ? `Best for ${x.best}.` : null),
              loved: t >= PLAYERS_MIN ? { pct: Math.round((100 * x.pos) / t), n: t } : null, price: p ? usd(p.usd) : null }; })}
          feed={<MentionsProvider {...mxProps}><EnergyReviews reviews={v13Feed} lines={Object.fromEntries(rs.map(x => [x.id, keyPoint(x)]))}
            sub={[plural(rs.length, "review"), rdTone ? "Reddit and forums" : null].filter(Boolean).join(" · ")}
            reddit={rdTone && (rd || reddit.length > 0) ? { sub: `Summary of ${W.person} posts`, take: rdTone.word, tone: rdTone.k, line: rd?.headline ?? rdLine ?? "",
              body: rd ? <div id="reddit-card"><RedditBox rd={rd} noHead/></div> : <div id="reddit-card"><RedditRoundup items={reddit}/></div> } : null}
            experts={null}/></MentionsProvider>}
          xp={ePicks.length > 0 ? <ExpertBox picks={ePicks} more={Math.max(0, picks.length - ePicks.length)}/> : null}
          vote={voteBox}
          discussion={talk}
          sticky={stick && <StickyPrice name={name} pic={pic} price={stick.price} priceWord={stick.word} cta={stick.cta}/>}/>
      </div>
    </Shell>;
  }

  return <Shell active="rackets">
    <JsonLd data={ld}/>
    {/* The mock's third font (README tokens): JetBrains Mono for the small "check price ↗" links, this page only. */}
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=swap" precedence="default"/>
    {/* SkinRecs header 4a (owner handoff 2026-11-23): Inter 800 for the name, Barlow Condensed 800 for TL;DR and the price. */}
    {SKIN && <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Barlow+Condensed:wght@800&display=swap" precedence="default"/>}
    <div className={`thc thc-v19${v13 ? " thc-v13top" : ""}`}>
      {/* Head (owner mock 2026-11-23): photo · name, tags, TL;DR with ✓ and ✗ points, the players' vote box · the price box. */}
      {/* Header 4a (owner handoffs 2026-11-23, skin then pickleball): one outlined panel, photo / main / prices columns (creators.css .thc-hd4). */}
      {v13 ? <header id="thc-top" className="v13-hero">
        {/* Handoff 7 top (2026-11-28): the photo, a grey meta line, the name, the TL;DR as one bold line (no label, no +/-
            points), the players' vote bar; the white price box on the right with the page's one filled button. */}
        <div className="v13-hero-l">
          <div className="v13-photo">{pic ? <img src={pic} alt={name}/> : <span className="th-ph" aria-hidden="true"/>}</div>
          <div className="v13-hero-m">
            <span className="v13-meta">{[brand?.name, shownStyle ? STYLE_WORD[shownStyle] : null, ...specs.slice(0, 2),
              showVotes ? `from ${plural(rs.length, "review")} and ${votes.total.toLocaleString("en-US")} ${W.person} ${votes.total === 1 ? "vote" : "votes"}` : `from ${plural(rs.length, "review")}`].filter(Boolean).join(" · ")}</span>
            <h1>{name}</h1>
            {/* The TL;DR as a smaller line under the name (owner 2026-11-28, as the mock), no label and no +/- points. */}
            {/* Two lines at most (owner 2026-11-28): the TL;DR's first sentence, clamped in CSS. */}
            {tldr && <p className="v13-tldr">{tldr.split(/(?<=[.!?])\s+(?=[A-Z])/)[0]}</p>}
            {row?.newer && <span className="thc-specline">{"Previous model. Replaced by the "}<a href={th(row.newer.href)}>{withoutYear(row.newer.name)}</a>{"."}</span>}
            {!showVotes ? auSentiment && <div className="v13-votes"><span className="h"><strong>{`Reddit and reviews: ${auSentiment.word.toLowerCase()}`}</strong><a href="#vote">Vote ↓</a></span></div>
            : <div className="v13-votes">
              <span className="h"><strong>{`${votes.total.toLocaleString("en-US")} ${W.person} ${votes.total === 1 ? "vote" : "votes"}`}</strong><a href="#vote">Vote ↓</a></span>
              {votes.total > 0 ? <><span className="bar" aria-hidden="true">{KEYS.map(k => votes[k] > 0 && <i key={k} className={k} style={{ flex: votes[k] }}/>)}</span>
                <span className="cnt">{KEYS.map(k => <span key={k}><i className={k} aria-hidden="true"/>{`${votes[k].toLocaleString("en-US")} ${k === "pos" ? "loved" : k === "mix" ? "mixed" : "not for me"}`}</span>)}</span></>
                : <span className="thc-none">No votes yet. Be the first.</span>}
            </div>}
          </div>
        </div>
        {/* PadelRecs: the padel shops' box (each shop's own price and currency), as on the current layout. */}
        {shops.length > 0 ? <V13ShopBox offers={shops}/>
        : (cta || buy.length > 0) && <section id="buy" className="v13-buy">
          {low && <span className="p"><strong>{usd(low.price)}</strong><span>{`lowest of ${plural(buy.length, "shop")}`}</span></span>}
          {cta && <a className="v13-cta" href={cta.url} target="_blank" rel={cta.rel}>{`Check price at ${top ? shortShop(top.shop) : shop?.where ?? "the shop"} ↗`}</a>}
          {(!low || (amazonFirst && !top)) && shop?.rel.includes("sponsored") && <span className="thc-pbox-on">{`Affiliate link: ${niche.site.name} may earn a small commission. `}<a href={th("/affiliate-disclosure")}>Learn more</a></span>}
          {listed.length > 0 && <details className="v13-shops"><summary>{`Show ${plural(listed.length, "other shop")}`}</summary>
            {listed.map(o => <span key={o.shop} className="row"><span className="nm" title={o.shop}>{shortShop(o.shop)}</span><strong>{usd(o.price)}</strong>
              <a className="thc-mono" href={o.url} target="_blank" rel={relOf(o.affiliate)}>check ↗</a></span>)}
            {page.prices && <span className="thc-note">{`Checked ${shortDay(page.prices.checked)}.${amazonAsOf ? ` Amazon price as of ${amazonAsOf} UTC.` : ""}${buy.some(o => o.affiliate || o.shop === "Amazon") ? " Some links are affiliate links." : ""}`}</span>}</details>}
        </section>}
      </header>
      : <header id="thc-top" className="thc-head thc-hd3 thc-hd4">
        <div className="thc-photo">{pic ? <img src={pic} alt={name}/> : <span className="th-ph" aria-hidden="true"/>}</div>
        <div className="thc-head-m">
          <h1>{name}</h1>
          {tags.length > 0 && <span className="thc-tags">{tags.map((t, k) => <span key={t} className={k === 0 && (shownStyle || SKIN) ? "on" : undefined}>{t}</span>)}</span>}
          {/* The catalogue's specs as one plain grey line under the tags (owner 2026-11-24: pills were too busy). */}
          {specs.length > 0 && <span className="thc-specline">{specs.join(" · ")}</span>}
          {/* A previous model says so and links the one that replaced it (Grok audit 2026-11-24, PickleballRecs). */}
          {row?.newer && <span className="thc-specline">{"Previous model. Replaced by the "}<a href={th(row.newer.href)}>{withoutYear(row.newer.name)}</a>{"."}</span>}
          {/* LaptopRecs: an older generation links to the newest of its line (app/thread/newer-version.tsx). */}
          {LT && <NewerVersion slug={slug} className="thc-newer"/>}
          {thinTldr && <div className="thc-tldr">
            <span className="thc-tldr-h"><b>TL;DR</b><span>{`From ${plural(rs.length, "review")}`}</span></span>
            <span className="thc-tldr-t">{yc ? <MentionsProvider {...mxProps}><MentionText text={thinTldr}/></MentionsProvider> : thinTldr}</span>
          </div>}
          {!thin && (tldr || plus.length > 0 || minus) && <div className="thc-tldr">
            <span className="thc-tldr-h"><b>TL;DR</b><span>{`From ${plural(rs.length, "review")}`}</span></span>
            {tldr && <span className="thc-tldr-t">{yc ? <MentionsProvider {...mxProps}><MentionText text={tldr}/></MentionsProvider> : tldr}</span>}
            {(plus.length > 0 || minus) && <span className="thc-pts2">{plus.map(t => <span key={t} className="pos">{`✓ ${t}`}</span>)}{minus && <span className="neg">{`✕ ${minus}`}</span>}</span>}
          </div>}
          {/* The site's own players (owner 2026-11-22, #651): the bar and shares, never the creator reviews. */}
          {!showVotes ? auSentiment && <div className="thc-vbox"><span className="thc-vbox-h"><strong>{`Reddit and reviews: ${auSentiment.word.toLowerCase()}`}</strong><a href="#vote">Vote ↓</a></span></div>
          : <div className="thc-vbox">
            <span className="thc-vbox-h"><strong>{`${votes.total.toLocaleString("en-US")} ${W.person} ${votes.total === 1 ? "vote" : "votes"}`}</strong>{!PLAIN && <a href="#vote">Vote ↓</a>}</span>
            {votes.total > 0 ? <><span className="thc-vbar" aria-hidden="true">{KEYS.map(k => votes[k] > 0 && <i key={k} className={k} style={{ flex: votes[k] }}/>)}</span>
              {/* 4a: raw counts with colour dots, so the three add up to the total. */}
              <span className="thc-vcnt">{KEYS.map(k => <span key={k}><i className={k} aria-hidden="true"/>{`${votes[k].toLocaleString("en-US")} ${k === "pos" ? "loved" : k === "mix" ? "mixed" : "not for me"}`}</span>)}</span></>
              : <span className="thc-none">{PLAIN ? "No votes yet." : "No votes yet. Be the first."}</span>}
          </div>}
        </div>
        {shops.length > 0 ? <div className="thc-head-r"><ShopBox offers={shops}/></div>
          : (buy.length > 0 || cta) && <div className="thc-head-r">
          {/* The price box: the lowest in-stock price, the page's one filled Check price button, the shops as quiet links. */}
          <section id="buy" className={`thc-box1 thc-pbox${SKIN && !low && !buy.length ? " empty" : ""}`}>
            {/* SkinRecs has no shop prices yet (owner 2026-11-23: prices later): a small Where to buy box, the shop link only. */}
            {low && <><span className="thc-pbox-l">Lowest price today</span><strong className="thc-pbox-p">{usd(low.price)}</strong>
              <span className="thc-pbox-s">{/* The shops listed below (owner 2026-11-23), not every in-stock offer. */}{buy.length > 0 && `In stock at ${plural(buy.length, "shop")}`}</span></>}
            {/* With a price shown (owner 2026-11-23) the button names its shop: the lowest in-stock shop ("Desert Paddles ›",
                its "(brand store)" note left off), or on SkinRecs "Amazon ›". */}
            {cta && <a className="thc-cta wide" href={cta.url} target="_blank" rel={cta.rel}>{ctaText}</a>}
            {/* The affiliate note under the shop button (owner 2026-11-23), linking to the site's disclosure page. */}
            {/* Every site (owner 2026-11-23: "place affiliate note below any amazon link"); skin also names the shop otherwise. */}
            {(!low || (amazonFirst && !top)) && shop && (SKIN || shop.rel.includes("sponsored")) && <span className="thc-pbox-on">{shop.rel.includes("sponsored")
              ? <>{`Affiliate link: ${niche.site.name} may earn a small commission. `}<a href={th("/affiliate-disclosure")}>Learn more</a></> : `on ${shop.where}`}</span>}

            {/* The button's own shop is not listed again below it (owner 2026-11-23). */}
            {listed.length > 0 && <div className="thc-pbox-list">{listed.map(o => <div key={o.shop} className="thc-shop2"><strong title={o.shop}>{shortShop(o.shop)}</strong>
              <span className="thc-price">{usd(o.price)}</span><a className="thc-mono" href={o.url} target="_blank" rel={relOf(o.affiliate)}>check ↗</a></div>)}</div>}
            {/* Back under the shops (owner 2026-11-23): the check date and, where any link is one, the affiliate note. */}
            {page.prices && buy.length > 0 && <span className="thc-note">{`Checked ${shortDay(page.prices.checked)}.${amazonAsOf ? ` Amazon price as of ${amazonAsOf} UTC.` : ""}${buy.some(o => o.affiliate || o.shop === "Amazon") ? " Some links are affiliate links." : ""}`}</span>}
          </section>
          {/* SkinRecs (owner mock 2026-11-23): the fit check sits under Check price, where one shop leaves room. */}
          {SKIN && !low && <SkinCompactFit id={r.id} wire={skinWire} links={skinLinks} side/>}
        </div>}
      </header>}
      {/* Is this paddle right for me? as one row under the head (owner mock 2026-11-23). */}
      {/* SkinRecs with store prices (owner 2026-11-23): the price list fills the right column, so its fit check moves to
          this full-width row, as on PickleballRecs; Amazon-only products keep it under the button. */}
      {siteFit !== undefined ? siteFit && <div className="thc-fitrow">{siteFit}</div>
        : <div className="thc-fitrow"><CompactFit id={r.id} title={`Is this ${niche.words.one} right for me?`} sub="Pick your level and style" bar/></div>}
      <div className="thc-rule"/>
      {/* The quiet sticky price bar (paddle page v3): the same price and button as the head, once the head is off screen. Back on v13 too (owner 2026-11-28). */}
      {stick && <StickyPrice name={name} pic={pic} price={stick.price} priceWord={stick.word} cta={stick.cta}/>}

      {v13 ? <main className="thc-body thc-v13">
        <h2 className="v13-big" id="everyone">What everyone says</h2>
        <section className="v13-card">
          {/* Short version v2 (owner mock 2026-11-28): two columns. Left: the title, the yellow box (a headline where one is
              written, then the sources line), and label/text rows split by rules (the consensus blocks, then Reddit with its
              icon). Right, behind a rule: Often compared to. */}
          <div className="v13-short2 one">
            <div className="v13-main">
              <span className="v13-t2"><strong className="v13-t">The short version</strong>{points.length > 0 && <span>Tap + to see how reviewers and players rate it</span>}</span>
              <div className="v13-hbox">{wrap?.headline && <strong className="v13-head">{wrap.headline}</strong>}
                <span className="v13-based">{`Based on ${plural(rs.length, "review")}: `}
                {KEYS.filter(k => n[k] > 0).map((k, i, a) => <Fragment key={k}><i className={k} aria-hidden="true"/><strong>{`${n[k]} ${k === "pos" ? "loved it" : k === "mix" ? "mixed" : "not for me"}`}</strong>{i < a.length - 1 ? ", " : "."}</Fragment>)}
                {rdTone && <>{" Reddit and forums: "}<i className={rdTone.k} aria-hidden="true"/><strong>{rdTone.word.toLowerCase()}</strong>{"."}</>}</span></div>
              {/* Short version prose (owner mock 2026-11-28): what reviewers like, the catch, then Reddit in its own words,
                  never the long Reddit card's opening (reddit-roundups.json `short`). One yellow marker throughout. */}
              {points.length > 0 ? <ShortRows points={points} total={rs.length} votes={pointVotes} voteGroups={traitGroupsFor(niche.id)}
                also={pointsAlso}
                reddit={rdLine && <><mark className="on">On Reddit and forums</mark>{", "}{rd?.short ? markAll(rd.short.text, [rd.short.mark]) : rdLine[0]!.toLowerCase() + rdLine.slice(1)}</>}/>
              : <div className="v13-prose3">
                {wrap?.blocks?.length ? <>
                  <p>{markAll([wrap.blocks[0]!.text, ...wrap.blocks.slice(2).map(x => x.text)].join(" "), wrap.highlights.map(h => h.text))}</p>
                  {wrap.blocks[1] && <p>{markAll(wrap.blocks[1].text, wrap.highlights.map(h => h.text))}</p>}</>
                  : KEYS.filter(k => n[k] > 0).map(k => <p key={k}>{page.groups[k] || stanceLine(rs, k)}</p>)}
                {rdLine && <p><mark className="on">On Reddit and forums</mark>{", "}{rd?.short ? markAll(rd.short.text, [rd.short.mark]) : rdLine[0]!.toLowerCase() + rdLine.slice(1)}</p>}
              </div>}
            </div>
          </div>
          {/* Often compared to (owner mock 2026-11-28): a row of cards under What they agree on, each linking to that
              paddle's page here (no shop links). Photo, name, "In N reviews", the +/- lines. */}
          {compared.length > 0 && <div className="v13-part">
            <div className="v13-ph"><strong>Often compared to</strong><span>{`${niche.words.Many} the reviews held up against this one`}</span></div>
            <div className="v13-cmp2">{compared.map(({ x, href, men, line, plus: pl, minus: mi }) => <a key={x.id} className="v13-cc2" href={th(href)}>
              <span className="top"><span className="pic">{x.pic ? <img src={x.pic} alt="" loading="lazy"/> : null}</span>
                <span className="b"><strong>{shown(x.name, x.year)}</strong>{men > 0 && <span className="m">{`In ${plural(men, "review")}`}</span>}</span></span>
              {line && <span className="ln">{line}</span>}
              {(pl || mi) && <span className="pm">{pl && <span className="pos"><b>+</b>{` ${pl}`}</span>}{mi && <span className="neg"><b>−</b>{` ${mi}`}</span>}</span>}
              <span className="go">{`See the ${niche.words.one} →`}</span>
            </a>)}</div>
          </div>}
          <GlanceTable className="v13-part v13-glance" title="At a glance" sub="One line from each reviewer, Reddit and the expert lists. Tap to jump to the full summary." head={null} rows={g13} first={4}/>
        </section>

        <MentionsProvider {...mxProps}>
          <CreatorReviews reviews={v13Feed} count={rs.length} roundup={null} title="The long version"
            lead={(redditCard || listPicks.length > 0) && <>{listPicks.length > 0 && <ExpertPicks picks={listPicks}/>}{redditCard}</>}/>
        </MentionsProvider>

        <div className="v13-comm"><h2 className="v13-big">Community</h2><span>{`Votes and comments from ${niche.site.name} ${W.people}.`}</span></div>
        {voteBox}
        {talk}
      </main>
      : <main className="thc-body">
        {/* From players (paddle page v3): what players say on Reddit and forums, and the site's own vote, side by side. */}
        {(!PLAIN || rd || reddit.length > 0) && <div className="thc-sech">
          <h2>{`From ${W.people}`}</h2>
          <span>{rd || reddit.length > 0 ? `What ${W.people} say on Reddit and forums${PLAIN ? "." : `, and how ${niche.site.name} ${W.people} vote.`}` : `How ${niche.site.name} ${W.people} vote.`}</span>
        </div>}
        {/* LaptopRecs: the Reddit card alone, when there is one (no vote boxes there). */}
        {PLAIN ? (rd || reddit.length > 0) && <div className="thc-duo one">{rd ? <RedditBox rd={rd}/> : <RedditRoundup items={reddit}/>}</div>
        : <div className={`thc-duo${rd || reddit.length ? "" : " one"}`}>
          {rd ? <RedditBox rd={rd}/> : reddit.length > 0 && <RedditRoundup items={reddit}/>}
          {/* Played it? Vote and rate it: the would-you-buy-it-again bars and the site's vote boxes (lib/thread/creator-votes.ts;
              PickleballRecs four), the stored votes loading live, one tap, no account. */}
          {voteBox}
        </div>}

        {/* Reviews from around the web: the heading and where the reviews come from (the counted reviews, so the parts add
            up to every other "N reviews" on the page). */}
        <div className="thc-web">
          <h2>Reviews from around the web</h2>
          <span className="thc-srcs">{([["youtube", srcN.youtube, plural(srcN.youtube, "YouTube review")], ["blog", srcN.blog, plural(srcN.blog, "blog review")],
            ["tiktok", srcN.tiktok, plural(srcN.tiktok, "TikTok")]] as const).filter(x => x[1] > 0).map(([k, , t], i) => <Fragment key={k}>
            {i > 0 && <span className="thc-srcs-dot" aria-hidden="true">·</span>}
            <span>{k === "youtube" ? <span className="thc-yt" aria-hidden="true"/> : k === "blog" ? <span className="thc-blog-ic" aria-hidden="true"/> : <span className="thc-tt-i" aria-hidden="true">♪</span>}{t}</span></Fragment>)}</span>
        </div>

        {/* Review consensus (paddle page v3, in place of The short version and How it plays): the written wrap-up with its
            yellow (pros) and pink (cons) marks, or the stance lines where none is written; the takes and their bar; How it
            plays in words along the bottom. No +/- lines here (the TL;DR has them). */}
        {thin ? shownFeed.length === 0 && <p className="thc-none thc-thin-empty">{`No ${niche.words.one} reviews summarized here yet.`}</p>
        : <section id="sentiment" className="thc-box1 flush thc-cons">
          <div className="thc-cons-top">
            <div className="thc-cons-l">
              <strong className="thc-cons-t">Review consensus</strong>
              {wrap ? (yc ? <MentionsProvider {...mxProps}><Wrap w={wrap} links/></MentionsProvider> : <Wrap w={wrap}/>)
                : <div className="thc-wrap">{KEYS.filter(k => n[k] > 0).map(k => <p key={k}><strong>{`${STANCE_LABEL[k]}. `}</strong>{page.groups[k] || stanceLine(rs, k)}</p>)}</div>}
            </div>
            <div className="thc-cons-r">
              <span className="thc-cons-n"><span className="pos">{`${n.pos} loved it`}</span><span className="mix">{`${n.mix} mixed`}</span><span className="neg">{`${n.neg} not for me`}</span></span>
              <span className="thc-vbar" aria-hidden="true">{KEYS.map(k => n[k] > 0 && <i key={k} className={k} style={{ flex: n[k] }}/>)}</span>
              <a className="thc-wrap-all" href="#reviews">{`Read all ${rs.length} summaries ↓`}</a>
            </div>
          </div>
          {how.length > 0 && <div className="thc-cons-g" aria-label={howTitleFor(niche.id)}>{how.map(h => <span key={h.k} title={h.line}>
            <span>{h.label}</span><strong className={h.word ? wordTone(h.word) : "none"}>{h.word ?? "–"}</strong></span>)}</div>}
        </section>}

        {/* Picked in expert lists (owner mockup 2026-11-26): under the consensus, above the table. */}
        {listPicks.length > 0 && <ExpertPicks picks={listPicks}/>}

        {/* N reviews at a glance: three rows, then Show all N (live/glance-table.tsx). */}
        {!thin && <GlanceTable title={`${plural(rs.length, "review")} at a glance`} sub="Tap a row to jump to the full summary"
          head={<div className={`thc-g-row thc-g-head${CONFIGS ? " cfg" : ""}`}><span>Reviewer</span><span>Take</span>{CONFIGS && <span className="cfg-l">Config</span>}<span className="kp">Key point</span></div>}
          rows={glance.map(gRow)}/>}

        <MentionsProvider {...mxProps}>
          {shownFeed.length > 0 && <CreatorReviews reviews={shownFeed} count={rs.length} roundup={null} {...(CONFIGS ? { configs: true, axis: configAxisFor(niche.id, slug) } : {})}/>}
        </MentionsProvider>

        {/* PadelRecs' member stories that name this racket (the pilot), as on its v7b racket page. */}
        {tales.length > 0 && <section className="thc-sec2">
          <div className="thc-sec2-h"><h2>{`Stories with the ${name}`}</h2><a href={th("/stories")}>All stories →</a></div>
          <ul className="th-stories sm">{tales.map(t => <li key={t.id}><a className="th-story-t" href={th(`/stories/${t.slug}`)}>{t.title}</a>
            <span className="th-story-by"><strong>{t.author.name}</strong><MemberMark/></span></li>)}</ul>
        </section>}

        {/* Similar paddles, above the comments now (paddle page v3): the ones reviewers mention first, tagged. */}
        {similar.length > 0 && <section className="thc-sec2">
          <div className="thc-sec2-h"><h2>{`Similar ${niche.words.many}`}</h2>
            {brand && <a href={th(`/brands/${brand.slug}`)}>{`All ${brand.name} ${niche.words.many} →`}</a>}</div>
          <div className="thc-sim">{similar.map(({ x, href, pos, mix, neg, unit, price, men }) => { const t = pos + mix + neg;
            return <div key={x.id} className="thc-sim-c">
              <a className="thc-sim-ph" href={th(href)} tabIndex={-1} aria-hidden="true">{x.pic ? <img src={x.pic} alt={x.name} loading="lazy"/> : null}</a>
              <a className="thc-sim-n" href={th(href)}>{shown(x.name, x.year)}</a>
              {(x.line || x.best) && <span className="thc-sim-l">{x.line ?? `Best for ${x.best}.`}</span>}
              {men > 0 && <span className="thc-sim-men">{`Mentioned in ${plural(men, "review")}`}</span>}
              {t > 0 && <span className="thc-sim-s"><span className="thc-sim-bar" aria-hidden="true"><i className="pos" style={{ flex: pos }}/><i className="mix" style={{ flex: mix }}/><i className="neg" style={{ flex: neg }}/></span>
                <span>{`${pos} of ${t} ${unit} loved it`}</span></span>}
              <span className="thc-sim-f">{price ? <a className="thc-mono" href={price.url} target="_blank" rel={price.rel}>{price.label}</a>
                : <a href={th(href)}>{`See the ${niche.words.one} →`}</a>}</span>
            </div>; })}</div>
          {/* Under any affiliate price link here too (owner 2026-11-23). */}
          {similar.some(x => x.price?.rel.includes("sponsored")) && <span className="thc-note thc-sim-aff">{`Some price links are affiliate links: ${niche.site.name} may earn a small commission. `}<a href={th("/affiliate-disclosure")}>Learn more</a></span>}
        </section>}

        {/* Comments (the mock's last section): the site's own discussion for this paddle, the same thread as its product page. */}
        {!PLAIN && talk}
      </main>}
    </div>
  </Shell>;
}

/** Text with each phrase marked (the short version's one yellow marker). */
function markAll(t: string, phrases: string[]): ReactNode[] {
  const out: ReactNode[] = []; let rest = t, k = 0;
  for (;;) { let best = -1, hit = "";
    for (const h of phrases) { const at = h ? rest.indexOf(h) : -1; if (at >= 0 && (best < 0 || at < best)) { best = at; hit = h; } }
    if (best < 0) { out.push(rest); return out; }
    out.push(rest.slice(0, best), <mark key={k++}>{hit}</mark>); rest = rest.slice(best + hit.length); }
}
/** The Reddit line's word (paddle page v13): from the posts' own takes, the same rule as the Reddit card's headline, never a number. */
const toneOf = (pos: number, neg: number, all: number) => pos * 2 > all ? { k: "pos", word: "Mostly positive" } as const
  : neg * 2 > all ? { k: "neg", word: "Mostly negative" } as const : { k: "mix", word: "Mixed" } as const;
/** A marker for a row sentence written without one (energy page, owner 2026-11-29: "use highlights on How it plays"): the
 *  longest run of 2 to 6 words that the sentence shares with one of the reviews' own evidence phrases, never only short
 *  filler words. Copied from the sentence, so the mark always matches it; none found, no mark. */
const FILLER = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "on", "with", "for", "is", "it", "its", "that", "but", "at", "as", "by", "be", "are", "this", "very", "more", "some", "few", "than", "into", "from", "when", "over", "just", "also", "still", "even", "much", "well", "only",
  "about", "after", "while", "have", "been", "they", "expected", "settle", "finish", "points", "makes", "gets", "feels", "little"]);
function autoMark(sentence: string, evidence: string[], label = ""): string[] {
  // A run made only of the point's own name ("sweet spot", "drops and resets") says nothing: it needs a describing word.
  const own = new Set([...label.toLowerCase().split(/[^a-z]+/), "sweet", "spot", "spin", "power", "resets", "reset", "dinks", "drops", "comfort", "arm"]);
  const low = sentence.toLowerCase(); let best = "";
  for (const ev of evidence) { const w = ev.toLowerCase().replace(/[^a-z0-9' -]+/g, " ").split(/\s+/).filter(Boolean);
    for (let n = Math.min(6, w.length); n >= 2 && n * 6 > best.length; n--) for (let k = 0; k + n <= w.length; k++) {
      const run = w.slice(k, k + n); if (run.filter(x => !FILLER.has(x) && !own.has(x) && x.length >= 4).length < 1 || FILLER.has(run[0]!) || FILLER.has(run[n - 1]!)) continue;
      const t = run.join(" "), at = low.search(new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`));
      if (at >= 0 && t.length > best.length) best = sentence.slice(at, at + t.length); } }
  return best ? [best] : [];
}
/** A name without its leading brand ("Six Zero Coral Pro 16mm" → "Coral Pro 16mm"), for the energy page's brand line. */
const stripBrand = (name: string, brand: string | null | undefined) => brand && name.toLowerCase().startsWith(`${brand.toLowerCase()} `) ? name.slice(brand.length + 1) : name;
/** Text compared as words only (case, punctuation and quote marks ignored). */
const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
/** A comparison line about price is left out (owner 2026-11-28: no dollar comparisons in Often compared to). */
const PRICE_WORDS = /\$|\bdollars?\b|\bbucks\b|\bcheaper\b|\bpricier\b|\bexpensive\b|\bprice/i;
/** One "What they agree on" point (db/creators/review-points.json, planned shape, owner 2026-11-28): the point, one line,
 *  and the reviews tagged with it, each agreeing or not. `players` (a vote share on the same point) shows only from
 *  PLAYERS_MIN votes. */
/** One "What they agree on" point (pilot 2026-11-28, db/creators/review-points.json): the reviews that cover it, each tagged
 *  pos / mix / neg with a short phrase copied word for word from our own summary of that review. `line` is one of those
 *  phrases (never written for the page). `players` (a vote share on the same point) shows only from PLAYERS_MIN votes. */
type AgreePoint = { key: string; label: string; line: string;
  /** The written row sentence and its one marker phrase (owner 2026-11-28); the line is the fallback. */ sentence?: string; mark?: string; reviews: { review_id: string; stance: "pos" | "mix" | "neg"; evidence: string }[];
  players?: { pct: number; n: number } };
/** A point shows once this many of the paddle's reviews cover it. */
const POINT_MIN = 3;
/** Words that tie a quote, chapter or Reddit phrase to a point. The cards' links stay on the page (owner 2026-11-28). */
const PB_POINT_WORDS: Record<string, RegExp> = { resets: /reset|dink|drop|touch|soft game|block|kitchen/i, spin: /spin|grit|rpm|texture/i,
  sweet: /sweet ?spot|forgiv|dead ?spot|off.?cent|mishit/i, power: /power|pop|drive|put.?away|pace|speed/i, comfort: /\barm\b|elbow|wrist|shoulder|vibrat|comfort/i };
/** The vote box behind each point (pickleball's stored groups) and its "rates it well" option; Resets and dinks has none. */
const PB_POINT_VOTES: Record<string, { key: string; good: string }> = { spin: { key: "spin", good: "lots" }, sweet: { key: "sweet_spot", good: "big" },
  comfort: { key: "arm", good: "very" }, power: { key: "pop", good: "high" } };
/** PadelRecs' five points (PM 2026-11-28, v13 on padel): power, control, sweet spot, arm comfort, maneuverability. Only the
 *  three with a matching vote box (lib/thread/traits.ts PADEL_TRAIT_GROUPS) get a players' share; "Plays like" is a style,
 *  not a rating, so power and control stay reviewers only. */
const PADEL_POINT_WORDS: Record<string, RegExp> = { power: /power|smash|pop|exit|punch|pace|x3|x4|by 3|by 4/i, control: /control|precis|placement|accura|lob|defen/i,
  sweet: /sweet ?spot|forgiv|off.?cent|mishit|tolerant/i, comfort: /\barm\b|elbow|wrist|shoulder|vibrat|comfort/i, maneuver: /maneuv|manoeuv|handl|light|quick|nimble|wield/i };
const PADEL_POINT_VOTES: Record<string, { key: string; good: string }> = { sweet: { key: "sweet_spot", good: "big" },
  comfort: { key: "arm", good: "very" }, maneuver: { key: "maneuver", good: "very" } };
/** The short version's rows (owner mock handoff 9 "Short Version 2b", 2026-11-28): one closed row per point (name, grade
 *  word, a thin good/mixed/poor strip, one sentence, +). Open: one block per covering review with its caption, the players'
 *  split when the point has a vote box, and a link to the reviews. Then "Also worth knowing" (themes 3+ reviews raise outside
 *  the rows) and the Reddit paragraph. Word, strip, blocks and caption all come from the same counts (agree-grade.ts). */
/** One vote box's real site votes only (no review prefill, no owner override). */
function liveVotes(t: Awaited<ReturnType<typeof traitCounts>>, id: string, trait: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, n] of t.votes) { const [r, tr, c] = k.split("|"); if (r === id && tr === trait) out[c!] = (out[c!] ?? 0) + n; }
  return out;
}
function ShortRows({ points, total, votes, voteGroups, also, reddit }: { points: AgreePoint[]; total: number; also: string | null;
  votes: Record<string, Record<string, number>>; voteGroups: import("../../lib/thread/traits").TraitGroup[]; reddit: ReactNode }) {
  const rows = points.map(p => {
    const split = { pos: p.reviews.filter(x => x.stance === "pos").length, mix: p.reviews.filter(x => x.stance === "mix").length,
      neg: p.reviews.filter(x => x.stance === "neg").length }, g = reviewerGrade(split);
    return g ? { p, split, g } : null; }).filter((x): x is NonNullable<typeof x> => !!x);
  const keys = rows.map(x => x.p.key);
  return <div className="v13-rows">
    {rows.map(({ p, split, g }) => {
      const others = keys.filter(k => k !== p.key).map(k => POINT_WORDS[k]).filter((x): x is RegExp => !!x);
      const line = p.sentence ? markAll(p.sentence, p.mark ? [p.mark] : [])
        : pickLine(p.line, p.reviews.filter(x => g.side === "mix" || x.stance === g.side).map(x => x.evidence), others);
      const pv = POINT_VOTES[p.key], vg = pv ? voteGroups.find(v => v.key === pv.key) : undefined;
      const lean = pv && vg && votes[p.key] ? playersLean(votes[p.key]!, vg.options, pv.good) : null;
      const apart = lean ? disagreement(g.side, lean.side) : null;
      const first = p.reviews.find(x => x.stance === g.side) ?? p.reviews[0];
      return <details key={p.key} className="v13-row2">
        <summary><span className="k"><strong>{p.label}</strong><span className={`gr ${g.k}`}>{g.word}</span>
          <span className="sv-split" aria-hidden="true">{(["pos", "mix", "neg"] as const).map(k => split[k] > 0 && <i key={k} className={k} style={{ flex: split[k] }}/>)}</span></span>
          <span className="l">{line}</span><span className="pm" aria-hidden="true"/></summary>
        <div className="pan">
          <span className="who">Reviewers</span>
          <span className="b"><span className="blocks" aria-hidden="true">{(["pos", "mix", "neg"] as const).flatMap(k => Array.from({ length: split[k] }, (_, i) => <i key={`${k}${i}`} className={k}/>))}</span>
            <span className="cap">{splitText(split, total)}</span></span>
          {lean && <><span className="who">{W.People}</span>
            <span className="b"><span className="bar3" aria-hidden="true">{lean.parts.map(x => x.count > 0 && <i key={x.key} className={x.tone} style={{ flex: x.count }}/>)}</span>
              <span className="cap">{`${lean.text} · ${lean.parts.map(x => `${x.count} ${x.label.toLowerCase()}`).join(", ")}`}</span></span></>}
          {apart && <span className="apart">{apart}</span>}
          {first && <a className="go" href={`#cr-${first.review_id}`}>See the reviews ↓</a>}
        </div>
      </details>; })}
    {also && <div className="v13-row2 x"><span className="k"><strong>Also worth knowing</strong></span><span className="l">{also}</span></div>}
    {reddit && <p className="v13-rd2">{reddit}</p>}
  </div>;
}
/** SkinRecs' points (PM 2026-11-28, v13 on skin): five per product type, from twelve (db/creators/review-points.json carries
 *  each point's label). Only the two with a matching vote box (lib/thread/traits.ts SKIN_TRAIT_GROUPS) get a players' share. */
const SKIN_POINT_WORDS: Record<string, RegExp> = { hydration: /hydrat|moistur|dry|tight|flak|plump/i, texture: /textur|feel|light|heavy|greasy|sticky|absorb|sink|spread/i,
  gentle: /gentle|sting|burn|irritat|red|sensitive|break ?out|purg|calm/i, results: /result|clear|bright|smooth|fade|spot|line|glow|even/i,
  makeup: /makeup|foundation|pill|under/i, clean: /clean|remov|melt|makeup|sunscreen|dirt/i, after: /tight|strip|soft|after/i,
  scent: /scent|smell|fragran/i, cast: /cast|white|grey|gray/i, finish: /finish|dewy|glow|matte|shin|oily/i, eyes: /eyes?|milia/i,
  layering: /layer|pill|routine|under|over/i };
const SKIN_POINT_VOTES: Record<string, { key: string; good: string }> = { gentle: { key: "irritation", good: "none" }, makeup: { key: "makeup", good: "fine" } };
/** AudioRecs' points (owner 2026-11-29: "per-type points, e.g. headphones: Sound, Soundstage, Comfort, Build, Needs an amp,
 *  Value"): six per kind, the same as its vote boxes (lib/thread/traits.ts audioCreatorGroupsFor). Sound and soundstage are a
 *  signature, not a rating, so they stay reviewers only; the others get the players' share from real site votes. */
const AUDIO_POINT_WORDS: Record<string, RegExp> = { sound: /sound|tuning|signature|bass|mids|treble|warm|bright|neutral|balanced|v-shap/i,
  soundstage: /soundstage|stage|imaging|separation|wide|intimate|spacious/i, comfort: /comfort|clamp|weight|heavy|light|pads?\b|headband|hot|ears? hurt/i,
  fit: /\bfit|seal|tips?\b|falls? out|secure|nozzle|shells?\b/i, build: /build|plastic|metal|cable|sturd|durab|crack|broke|hinge|quality/i,
  amp: /\bamp\b|amplif|dongle|easy to drive|hard to drive|power|scales?|impedance|source/i, anc: /noise cancel|\banc\b|isolat|transparen|ambient/i,
  battery: /battery|charge|hours/i, calls: /\bmic\b|microphone|calls?\b/i, value: /value|price|worth|cheap|expensive|overpriced|money/i,
  detail: /detail|resolv|resolution|clarity|micro/i };
const AUDIO_POINT_VOTES: Record<string, { key: string; good: string }> = { comfort: { key: "comfort", good: "all_day" }, fit: { key: "fit", good: "secure" },
  build: { key: "build", good: "solid" }, amp: { key: "amp", good: "no" }, anc: { key: "anc", good: "excellent" },
  battery: { key: "battery", good: "lasts_days" }, calls: { key: "calls", good: "clear" }, value: { key: "value", good: "worth_it" },
  detail: { key: "detail", good: "lots" } };
/** DiscGolfRecs' five points (owner OK 2026-11-29, short version on discgolf): glide, turn and high-speed stability, fade,
 *  grip and plastic feel, beginner friendliness. Only the three whose vote box has a "rates it well" end (lib/thread/traits.ts
 *  DISCGOLF_TRAIT_GROUPS) get a players' share; stability and fade votes are a direction, not a rating, so they stay reviewers only. */
const DG_POINT_WORDS: Record<string, RegExp> = { glide: /glid|float|hang time|carry/i, stability: /\bturn|flip|understable|overstable|high.speed|holds? (its|the|a) line/i,
  fade: /\bfad(e|es|ing)\b|hook|dump|finish/i, grip: /grip|tacky|slick|plastic feel|in the hand|\brim\b/i, beginner: /beginner|newer|new players?|slow(er)? arms?|easy to throw/i };
const DG_POINT_VOTES: Record<string, { key: string; good: string }> = { glide: { key: "glide", good: "lots" }, grip: { key: "grip", good: "great" },
  beginner: { key: "level", good: "beginner" } };
const POINT_WORDS_BY: Record<string, Record<string, RegExp>> = { pickleball: PB_POINT_WORDS, padel: PADEL_POINT_WORDS, skin: SKIN_POINT_WORDS, audio: AUDIO_POINT_WORDS, discgolf: DG_POINT_WORDS };
const POINT_VOTES_BY: Record<string, Record<string, { key: string; good: string }>> = { pickleball: PB_POINT_VOTES, padel: PADEL_POINT_VOTES, skin: SKIN_POINT_VOTES, audio: AUDIO_POINT_VOTES, discgolf: DG_POINT_VOTES };
const POINT_WORDS = POINT_WORDS_BY[niche.id] ?? PB_POINT_WORDS, POINT_VOTES = POINT_VOTES_BY[niche.id] ?? PB_POINT_VOTES;

/** PadelRecs' price box: the padel shops (#679 data), in stock and cheapest first. The first in-stock shop is the one filled
 *  button with its own price and currency above it; up to 3 more shops sit under it as quiet links, the rest under "All N
 *  shops". Prices are never converted, so the box says "From" and never "Lowest". Server-rendered, no client code. */
const SHOP_ROWS = 3;
function ShopBox({ offers }: { offers: ShopOffer[] }) {
  const inStock = offers.filter(o => o.inStock), top = inStock[0] ?? null;
  const rest = offers.filter(o => o !== top), listed = rest.slice(0, SHOP_ROWS), more = rest.slice(SHOP_ROWS), day = newestCheck(offers);
  const row = (o: ShopOffer) => <div key={o.href} className="thc-shop2"><strong title={o.shop}>{o.short}</strong>
    <span className="thc-price">{o.inStock ? o.price : "Sold out"}</span><a className="thc-mono" href={o.href} target="_blank" rel={o.rel}>check ↗</a></div>;
  return <section id="buy" className="thc-box1 thc-pbox">
    {top && <><span className="thc-pbox-l">From</span><strong className="thc-pbox-p">{top.price}</strong>
      <span className="thc-pbox-s">{`In stock at ${plural(inStock.length, "shop")}`}</span>
      <a className="thc-cta wide" href={top.href} target="_blank" rel={top.rel}>{`${top.short} ›`}</a></>}
    {!top && <span className="thc-pbox-l">Sold out at every shop listed</span>}
    {listed.length > 0 && <div className="thc-pbox-list">{listed.map(row)}</div>}
    {more.length > 0 && <details className="thc-pbox-more"><summary>{`All ${offers.length} shops`}</summary><div className="thc-pbox-list">{more.map(row)}</div></details>}
    <span className="thc-note">{`${day ? `Checked ${day}. ` : ""}Each shop's own price and currency; shipping varies.${offers.some(o => o.affiliate) ? " Some links are affiliate links." : ""}`}</span>
  </section>;
}

/** PadelRecs on the v13 page (owner 2026-11-28: "like on pickleball, showing only the cheapest price with show N other"):
 *  the first in-stock shop's price (the list is in stock and cheapest first), the one filled button, every other shop behind
 *  "Show N other shops". Prices are never converted, so the line under the price counts shops and never says "lowest". */
function V13ShopBox({ offers }: { offers: ShopOffer[] }) {
  const inStock = offers.filter(o => o.inStock), top = inStock[0] ?? null, rest = offers.filter(o => o !== top), day = newestCheck(offers);
  return <section id="buy" className="v13-buy">
    {top ? <span className="p"><strong>{top.price}</strong><span>{`in stock at ${plural(inStock.length, "shop")}`}</span></span>
      : <span className="p"><span className="out">Sold out at every shop listed</span></span>}
    {top && <a className="v13-cta shop" href={top.href} target="_blank" rel={top.rel}>{`Check price at ${top.short} ↗`}</a>}
    {rest.length > 0 && <details className="v13-shops"><summary>{`Show ${plural(rest.length, "other shop")}`}</summary>
      {rest.map(o => <span key={o.href} className="row"><span className="nm" title={o.shop}>{o.short}</span><strong>{o.inStock ? o.price : "Sold out"}</strong>
        <a className="thc-mono" href={o.href} target="_blank" rel={o.rel}>check ↗</a></span>)}
      <span className="thc-note">{`${day ? `Checked ${day}. ` : ""}Each shop's own price and currency; shipping varies.${offers.some(o => o.affiliate) ? " Some links are affiliate links." : ""}`}</span></details>}
    {rest.length === 0 && day && <span className="thc-note">{`Checked ${day}. Shipping varies.`}</span>}
  </section>;
}

/** `blocks` (consensus pilot, owner 2026-11-28): 2-3 labelled blocks of 1-2 sentences each; shown in place of `paras` on
 *  sites with lib/thread/sites.ts CONSENSUS_BLOCKS. */
type Wrapup = { /** A one-line headline for the yellow box (owner mock 2026-11-28), where one is written. */ headline?: string; paras: string[]; highlights: { text: string; tone: "pos" | "neg" }[]; blocks?: { label: string; text: string }[] };

/** "In more detail" (pilot, owner OK 2026-11-23): 2-3 sentences on what the counts and tags can't show (who it suits, where
 *  the mixed takes come from, what it's compared with), written from all the reviews and checked by a second reader. */
function Wrap({ w, links = false, prose = false, v13 = false }: { w: Wrapup; /** PadelRecs: racket names in the plain text link. */ links?: boolean;
  /** Paddle page v13 (owner 2026-11-28: "just write the text like in the mockup"): plain paragraphs, no block labels. The
   *  blocks' own text where there are blocks: the first two as one paragraph, the rest as a second. */ prose?: boolean;
  /** Paddle page v13 (owner 2026-11-28, later): the first two blocks as blocks, any further one as a small grey note. */ v13?: boolean }) {
  let pk = 0;
  const plain = (t: string): ReactNode => links && t ? <MentionText key={`t${pk++}`} text={t}/> : t;
  const mark = (t: string) => { const out: ReactNode[] = []; let rest = t, k = 0;
    for (;;) { let best = -1, hi = -1;
      w.highlights.forEach((h, i) => { const at = rest.indexOf(h.text); if (at >= 0 && (best < 0 || at < best)) { best = at; hi = i; } });
      if (hi < 0) { out.push(plain(rest)); return out; }
      const h = w.highlights[hi];
      out.push(plain(rest.slice(0, best)), <mark key={k++} className={h.tone}>{h.text}</mark>);
      rest = rest.slice(best + h.text.length); } };
  // Under The short version title (owner 2026-11-23: one section), above the count boxes and tags.
  if (v13 && w.blocks?.length) return <div className="thc-wrap thc-blocks v13-blocks">
    {w.blocks.slice(0, 2).map((b, i) => <div key={i} className={`thc-block b${i}`}><strong>{b.label}</strong><p>{mark(b.text)}</p></div>)}
    {w.blocks.slice(2).map((b, i) => <p key={`n${i}`} className="v13-note"><strong>{`${b.label}: `}</strong>{mark(b.text)}</p>)}
  </div>;
  if (prose) { const b = w.blocks ?? [], paras = b.length ? [b.slice(0, 2).map(x => x.text).join(" "), b.slice(2).map(x => x.text).join(" ")].filter(Boolean) : w.paras;
    return <div className="thc-wrap v13-prose">{paras.map((p, i) => <p key={i}>{mark(p)}</p>)}</div>; }
  if (w.blocks?.length && consensusBlocksOn(niche.id)) return <div className="thc-wrap thc-blocks">
    {w.blocks.map((b, i) => <div key={i} className={`thc-block b${i}`}><strong>{b.label}</strong><p>{mark(b.text)}</p></div>)}
  </div>;
  return <div className="thc-wrap">
    {w.paras.map((p, i) => <p key={i}>{mark(p)}</p>)}
  </div>;
}

// No post or thread counts (owner 2026-11-24, every site): the box says "summary of player posts", never how many.
type Roundup = { /** The short version's Reddit sum-up (owner 2026-11-28), worded apart from the card. */ short?: { text: string; mark: string }; at: string | null; headline: string; tags: { tone: "pos" | "neg"; text: string; n?: number }[];
  paras: string[]; highlights: { text: string; url: string; /** Complaints only (owner 2026-11-28, hand-checked): kept off rows rated well. */ side?: "neg" }[] };

/** "Players on Reddit and forums", written from ALL the paddle's stored Reddit posts (pilot, owner OK 2026-11-23): a
 *  one-line headline, +/- tags each backed by 2+ posts, two short paragraphs (what players agree on, then what they raise
 *  that reviews don't), and 2-4 short real phrases marked with a numbered link to their post. Checked by a second reader. */
/** "Picked in expert lists" (owner mockup 2026-11-26: the full-width rows took too much room): a two-column grid of compact
 *  cards (one column on phones). Each card: a square badge with the place or award (lib/thread/expert-lists.ts badgeOf), the
 *  outlet, Watch or Read, a grey line with the award or the list's name, and one short reason. Six shown, the rest behind
 *  Show all N (a details box, no script). Server-rendered. */
const XP_FIRST = 6;
function ExpertPicks({ picks }: { picks: ShownPick[] }) {
  const card = (p: ShownPick) => { const b = badgeOf(p);
    return <li key={p.l.url + p.list} className="thc-xp-c">
      <span className={`thc-xp-b ${b.tone}${b.text.length > 3 ? " word" : ""}`} title={placeText(p)}>{b.text}</span>
      <span className="thc-xp-m">
        <span className="thc-xp-top"><strong>{p.l.outlet}</strong>
          <a className="thc-mono" href={p.l.url} target="_blank" rel="nofollow noopener">{`${p.l.platform === "youtube" ? "Watch" : "Read"} ↗`}</a></span>
        <span className="thc-xp-sub" title={p.l.title}>{p.label ?? p.l.title}</span>
        <span className="thc-xp-r">{p.reason}</span>
      </span>
    </li>; };
  return <section id="expert-lists" className="thc-box1 thc-xp">
    <div className="thc-h"><strong>Picked in expert lists</strong><span>{picksSummary(picks)}</span></div>
    <ul className="thc-xp-g">{picks.slice(0, XP_FIRST).map(card)}</ul>
    {picks.length > XP_FIRST && <details className="thc-xp-more"><summary>{`Show all ${picks.length}`}</summary><ul className="thc-xp-g">{picks.slice(XP_FIRST).map(card)}</ul></details>}
  </section>;
}

function RedditBox({ rd, noHead = false }: { rd: Roundup; /** Paddle page v13: the headline is At a glance's Reddit line, so the card leaves it out. */ noHead?: boolean }) {
  const day = rd.at ? new Date(rd.at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : null;
  // Mark each highlight where it sits in the paragraph, with its source number after it.
  const mark = (t: string) => { const out: ReactNode[] = []; let rest = t, k = 0;
    for (;;) { let best = -1, hi = -1;
      rd.highlights.forEach((h, i) => { const at = rest.indexOf(h.text); if (at >= 0 && (best < 0 || at < best)) { best = at; hi = i; } });
      if (hi < 0) { out.push(rest); return out; }
      const h = rd.highlights[hi];
      out.push(rest.slice(0, best), <mark key={k++}>{h.text}</mark>, <b key={k++} className="thc-num">{hi + 1}</b>);
      rest = rest.slice(best + h.text.length); } };
  return <article className="thc-card thc-rd">
    <div className="thc-card-b">
      <div className="thc-card-top"><span className="thc-av thc-rd-av" aria-hidden="true">r/</span>
        <span className="thc-name">{`${W.People} on Reddit and forums`}</span></div>
      <span className="thc-meta">{`${niche.site.name} summary of ${W.person} posts${day ? ` · ${day}` : ""}`}</span>
      {!noHead && <h3 className="thc-rd-h">{rd.headline}</h3>}
      <div className="thc-rd-tags">{rd.tags.map(t => <span key={t.text} className={`thc-rd-tag ${t.tone}`}>
        <i aria-hidden="true">{t.tone === "pos" ? "+" : "−"}</i>{t.text}</span>)}</div>
      {rd.paras.map((p, i) => <p key={i} className="thc-sum">{mark(p)}</p>)}
      {rd.highlights.length > 0 && <Sources n={rd.highlights.length}>{rd.highlights.map((h, i) => <a key={h.url + i} href={h.url} target="_blank" rel="noopener nofollow">
        <strong>{`[${i + 1}]`}</strong><span>{`${threadTitle(h.url) ?? "View the thread"} ↗`}</span></a>)}</Sources>}
    </div>
  </article>;
}

/** "Players on Reddit and forums" (Hybrid v19 mockup, owner 2026-11-22: fill the box like the mock). Real data only: the
 *  paddle's Reddit summaries (PickleballRecs summaries of each post). A headline from the posts' own takes, each summary in
 *  full with its short real quote marked and a numbered source chip, then the numbered thread links. Never counted as a review. */
function RedditRoundup({ items }: { items: import("./racket-data").RvCard[] }) {
  const pos = items.filter(c => c.verdict === "positive").length, neg = items.filter(c => c.verdict === "negative").length;
  const head = pos * 2 > items.length ? `${W.People} mostly like it.` : neg * 2 > items.length ? `${W.People} mostly have doubts.` : `${W.People} are split on it.`;
  const newest = items.map(c => c.at).filter(Boolean).sort().pop();
  const day = newest ? new Date(newest).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : null;
  // The post's short real quote, marked where it sits in its summary (the mock's yellow marker).
  const marked = (c: (typeof items)[number]) => { const q = c.head?.replace(/^[“"]|[”"]$/g, "").trim(), at = q ? c.text.indexOf(q) : -1;
    // Not in the summary: the quote follows it, marked, in the player's own words.
    return at >= 0 ? [c.text.slice(0, at), <mark key="m">{q}</mark>, c.text.slice(at + q!.length)] : q ? [c.text, " ", <mark key="m">{`“${q}”`}</mark>] : [c.text]; };
  const half = Math.ceil(items.length / 2), paras = [items.slice(0, half), items.slice(half)].filter(x => x.length);
  return <article className="thc-card thc-rd">
    <div className="thc-card-b">
      <div className="thc-card-top"><span className="thc-av thc-rd-av" aria-hidden="true">r/</span>
        <span className="thc-name">{`${W.People} on Reddit and forums`}</span></div>
      <span className="thc-meta">{`${niche.site.name} summary of ${W.person} posts${day ? ` · ${day}` : ""}`}</span>
      <h3 className="thc-rd-h">{head}</h3>
      {paras.map((ps, k) => <p key={k} className="thc-sum">{ps.map(c => { const n = items.indexOf(c) + 1;
        return <span key={c.id}>{marked(c)}<b className="thc-num">{n}</b>{" "}</span>; })}</p>)}
      {items.some(c => c.url) && <Sources n={items.filter(c => c.url).length}>{items.map((c, i) => c.url && <a key={c.id} href={c.url} target="_blank" rel="noopener nofollow">
        <strong>{`[${i + 1}]`}</strong><span><b>{c.who}</b>{` · ${c.thread ?? threadTitle(c.url) ?? "View the thread"} ↗`}</span></a>)}</Sources>}
    </div>
  </article>;
}

/** The Reddit box's numbered sources, collapsed behind "N sources ▾" (paddle page v3); a details box, no script. */
function Sources({ n, children }: { n: number; children: ReactNode }) {
  return <details className="thc-rd-more">
    <summary><span className="c">{`${plural(n, "source")} ▾`}</span><span className="o">Hide sources ▴</span></summary>
    <div className="thc-rd-src">{children}</div>
  </details>;
}
