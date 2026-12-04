// PickleballRecs paddle page, community focus (owner mock 2026-12-02, mocks-live/paddle): the live paddle address
// (/paddles/<slug>) on the forum sites renders this in place of the creator page. Real data only:
//  - the paddle, its price, shops, rankings, reviews and similar paddles: popPaddle (pop-paddle-data.ts), as before;
//  - "What players say": the Reddit roundup as the TL;DR, the live overall vote and the live vote boxes;
//  - the discussion and "Latest from the comments": the community feed for this paddle (forum-data.ts);
//  - expert picks (lib/thread/expert-lists.ts) and the newest Reddit threads with a summary (external reviews).
import { niche, catalogPath, catalogLabel } from "../../lib/niche";
import { communityPageOn } from "../../lib/thread/sites";
import { CW } from "../../lib/thread/community-words";
import { Shell } from "./shell";
import { CommunityFonts } from "./community-fonts";
import { threadRows } from "./data";
import { padelListData } from "./padel-list-data";
import { threadRankings } from "./rankings-data";
import { rowLinks } from "./row-links";
import { amazonButton } from "../../lib/amazon-offer";
import { amazonPhoto } from "../../lib/amazon-photos";
import { popCards } from "./pop-data";
import { popPaddle, type PdReview } from "./pop-paddle-data";
import { forumThreads } from "./forum-data";
import { expertPicks } from "../../lib/thread/expert-lists";
import { threadTitle } from "../../lib/thread/web-sources";
import { writtenTldr } from "../../lib/thread/written-tldr";
import { creatorVoteGroups } from "../../lib/thread/creator-votes";
import { audioCreatorGroupsFor, traitGroupsForType } from "../../lib/thread/traits";
import { traitSeed } from "../../lib/thread/trait-seed";
import { W } from "../../lib/thread/words";
import { withoutYear, shortModel } from "../../lib/brand-name";
import { coffeeYear } from "../../lib/coffee-specs";
import { JsonLd, crumbs } from "./seo";
import { paddleReviews } from "./paddle-reviews";
import { CommunityPaddle, type CommunityPaddleView, type PdVideo } from "./live/community-paddle";
import "./community-paddle.css";
import "./community-fix.css";

const TAKE = { pos: "Loved it", mix: "Mixed", neg: "Not for me" } as const;
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);
const sentence = (s: string | null) => { const t = (s ?? "").trim(); if (!t) return ""; const c = t.charAt(0).toUpperCase() + t.slice(1); return /[.!?]$/.test(c) ? c : `${c}.`; };
/** "Nov 23" (this year) or "Nov 23, 2025", as the mock prints review dates. */
const day = (d: string) => { const t = Date.parse(d); if (!Number.isFinite(t)) return d; const x = new Date(t), same = x.getUTCFullYear() === new Date().getUTCFullYear();
  return x.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(same ? {} : { year: "numeric" }), timeZone: "UTC" }); };
/** A review summary as the mock's paragraph: its quote, then what stood out and the trade-off, in its own words. */
const para = (r: PdReview) => [sentence(r.quote), sentence(r.plus), sentence(r.minus)].filter(Boolean).join(" ");
const clock = (s: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : null);
const ytId = (url: string, video: string | null) => video ?? /(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/.exec(url)?.[1] ?? null;
/** The thread a Reddit link points at (its /comments/<id>), so comments from one thread count once. */
const threadOf = (u: string) => /\/comments\/([a-z0-9]+)/i.exec(u)?.[1] ?? u;
const webItems = <T extends { sourceUrl: string }>(list: T[]) => { const seen = new Set<string>(); return list.filter(e => { const k = threadOf(e.sourceUrl); if (seen.has(k)) return false; seen.add(k); return true; }); };
/** Reddit cuts link slugs at about 50 characters, so a title that long is likely cut: it gets "…". */
const linkTitle = (u: string) => { const t = threadTitle(u); return t && t.length >= 44 ? `${t}…` : t; };
/** RunningRecs (2026-12-03, the community port): no creator cards yet, so a shoe's YouTube review summaries (external reviews,
 *  already written and shown on its old page) stand in for the video cards, newest first. Only summaries that keep the copy
 *  rules (no "praise", "verdict", prices, em dashes or "we/us"); blogs wait for runningrecs' vetted blog-domain list
 *  (db/allowed-blog-domains.json), so none show. */
const RN_WEB_VIDEOS = niche.id === "running" || niche.id === "simracing" || niche.id === "tennis" || niche.id === "coffee", RN_VIDEO_MAX = 6;
/** SimRacingRecs, TennisRecs and CoffeeRecs (2026-12-03/04): no creator cards either, so its blog review summaries (external reviews, shown on its old
 *  product page; banned domains are already hidden) stand in for the blog cards, and the product's written Reddit summary
 *  (rackets.review_summary, its "In short" lead when written that way) is the TL;DR when there is no roundup. */
const SIM_WEB = niche.id === "simracing" || niche.id === "tennis" || niche.id === "coffee";
const cleanSummary = (t: string) => !/prais|verdict|[$€£]\s?\d|—|\b(we|us|our)\b/i.test(t);
const SENT_TAKE = { positive: "Loved it", mixed: "Mixed", negative: "Not for me" } as const;
const monthYear = (d: string) => { const t = Date.parse(d.length === 7 ? `${d}-01` : d); return Number.isFinite(t) ? new Date(t).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }) : d; };

export async function CommunityPaddleBody({ slug }: { slug: string }) {
  // The community sites (PickleballRecs, SkinRecs since 2026-12-03 in its own words and soft look: community-words.ts,
  // community-fix.css .th-skin .lvp).
  if (!communityPageOn(niche.id)) return null;
  const [{ all, ctx }, d, lists, forum] = await Promise.all([threadRows(), padelListData(), threadRankings(), forumThreads()]);
  const r = all.find(x => x.slug === slug); if (!r) return null;
  const current = d.rows.filter(x => x.current !== false), rows = current.some(x => x.id === r.id) ? current : [r, ...current];
  const prices = await rowLinks(rows, { amazonFallback: true });
  const cards = await popCards(rows, { prices, external: ctx.data.external }), byId = new Map(cards.map(c => [c.id, c])), me = byId.get(r.id); if (!me) return null;
  const p = await popPaddle(r, me, { all: current, lists, cards: byId, external: ctx.data.external });
  const full = ctx.data.listed.find(x => x.id === r.id), brand = full ? ctx.data.brands.find(b => b.id === full.brandId) ?? null : null;
  const name = withoutYear(r.name), short = shortModel(name, brand?.name ?? me.brand);
  // The community for this paddle: its posts (newest first), who plays it, what got answered.
  const mine = forum.threads.filter(t => t.rackets.includes(r.id));
  const owners = new Set<string>(); for (const t of mine) { if (t.playsIt) owners.add(t.who); for (const x of t.replies) if (x.playsIt) owners.add(x.who); }
  // "157 players vote “lots of spin”": the spin box's top answer, when it is "Lots".
  const spin = p.hip.find(h => h.label === "Spin")?.vote?.[0];
  // Where to buy: Amazon always first (owner 2026-12-03), with the site's own tagged link (the saved listing, else the Amazon
  // lookup or a search for the name, as the creator page did); a price only when the sweep or the lookup has one.
  const live = await amazonButton({ name: r.name, brand: brand?.name ?? me.brand }).catch(() => null);
  const saved = full ? amazonPhoto(full as Parameters<typeof amazonPhoto>[0]) : null, amzUrl = saved?.url ?? live?.url ?? null;
  const amzRel = "sponsored nofollow noopener", hasAmz = p.shops.some(x => x.shop === "Amazon");
  const shops = amzUrl ? (hasAmz ? p.shops.map(x => x.shop === "Amazon" ? { ...x, url: amzUrl, rel: amzRel } : x)
    : [{ shop: "Amazon", price: live?.price ?? "", url: amzUrl, rel: amzRel, low: false }, ...p.shops]) : p.shops;
  // AudioRecs' vote boxes depend on the product (over-ear, IEM, earbuds, wireless, ANC), as on its creator page.
  const aw = niche.id === "audio" ? (await (await import("../audio/context")).audioContext()).wire.get(r.id) : undefined;
  // SimRacingRecs' depend on the product's type (wheelbase, pedals, cockpit...), as on its old product page.
  const groups = niche.id === "audio" ? (aw ? audioCreatorGroupsFor(aw) : []) : niche.id === "simracing" ? traitGroupsForType(niche.id, r.shape, r.id)
    // TennisRecs has no creator vote set: PickleballRecs' six, which its own groups share (lib/thread/traits.ts TENNIS_TRAIT_GROUPS).
    : niche.id === "tennis" ? ["plays_like", "level", "sweet_spot", "arm", "spin", "feel"].flatMap(k => traitGroupsForType(niche.id, null).filter(g => g.key === k)) : creatorVoteGroups(niche.id);
  const view: CommunityPaddleView = {
    id: r.id, name, short, root: { label: niche.id === "keyboard" ? niche.navLabel ?? niche.words.Many : niche.words.Many, href: catalogPath }, brand: brand ? { name: brand.name, href: `${catalogPath}?q=${encodeURIComponent(brand.name)}` } : null, pic: r.pic,
    rank: p.ranked.length ? `#${Math.min(...p.ranked.map(x => x.rank))}` : null, pills: [me.brand, me.shape ? `${me.shape[0]!.toUpperCase()}${me.shape.slice(1)}${CW.shapeWord}` : null, me.core].filter((x): x is string => !!x),
    sum: me.line, praise: spin && /^lots/i.test(spin.label) && spin.count >= 20 ? `${spin.count} players vote “lots of spin”` : null,
    pos: me.pos, mix: me.mix, neg: me.neg, price: me.price ? { amount: me.price.amount, label: prices[r.id]?.price?.label ?? `${me.price.amount ? `from ${me.price.amount} · ` : ""}check price ↗`, url: me.price.url, rel: me.price.rel } : null,
    owners: owners.size, ownerNames: [...owners].slice(0, 5), answered: mine.filter(t => t.kind === "question" && t.replies.length > 0).length,
    tldr: p.reddit?.text ?? null, reviewsCounted: p.reviewers.total, seed: traitSeed(niche.id, r.id), groups, traitsTitle: W.traitsTitle,
    reviews: await paddleReviews(r.id), nicknames: niche.form.quickVote?.nicknames ?? [],
    // "N community posts" goes to the community, which lists community posts only (owner 2026-12-02: start from zero).
    postsAll: { href: `/discussions?q=${encodeURIComponent(name)}`, n: mine.filter(t => t.community).length },
    videos: p.reviews.filter(x => x.kind === "youtube").map((x): PdVideo => { const id = ytId(x.url, x.video);
      return { who: x.who, take: TAKE[x.stance], date: day(x.date), text: para(x), url: x.url, video: x.video, len: clock(x.len), pic: id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : r.pic, ...(x.noEmbed ? { noEmbed: true } : {}) }; }),
    blogs: p.reviews.filter(x => x.kind === "blog").map(x => ({ who: x.who, take: TAKE[x.stance], date: day(x.date), text: para(x), url: x.url })),
    experts: expertPicks(niche.id, r.slug).map(x => ({ badge: `#${x.position}`, outlet: x.l.outlet, title: x.l.title, pick: x.label, date: `Updated ${monthYear(x.l.date)}`, url: x.l.url })),
    similar: p.similar.map(s => ({ href: s.c.href, name: withoutYear(`${s.c.brand} ${s.c.name}`.replace(new RegExp(`^${s.c.brand}\\s+${s.c.brand}\\s+`, "i"), `${s.c.brand} `)), pic: s.c.pic, line: s.plus ?? s.c.line, pos: s.c.pos, mix: s.c.mix, neg: s.c.neg })),
    shops, ranked: p.ranked.map(x => ({ rank: x.rank, label: x.label, href: x.href })).sort((a, b) => a.rank - b.rank),
    // The catalog's specs (owner 2026-12-02), in the site's spec order; empty ones are left out, and the shape (already a pill).
    // CoffeeRecs (owner 2026-12-04): the checked release year last (db/specs/coffee.json `released`), never the catalogue's
    // 2026 placeholder; products with no checked year show no row.
    specs: [...niche.specs.filter(s => s.column !== "shape").map(s => [s.label, String((full as Record<string, unknown> | undefined)?.[s.column] ?? "").trim()] as [string, string]),
      ...(niche.id === "coffee" ? [["Released", coffeeYear(r.slug)?.toString() ?? ""] as [string, string]] : [])].filter(([, v]) => v !== ""),
    // One item per Reddit thread (owner 2026-12-02: two comments from one thread looked doubled). A title from the link
    // ends in "…" when Reddit cut the link short.
    web: webItems(ctx.data.external.filter(e => e.racketId === r.id && e.sourcePlatform === "Reddit" && e.summary).sort((a, b) => (b.sourceDate ?? b.createdAt).localeCompare(a.sourceDate ?? a.createdAt)))
      .slice(0, 2).map(e => ({ sub: e.sourceUrl.match(/reddit\.com\/(r\/[A-Za-z0-9_]+)/)?.[1] ?? e.sourceName, title: linkTitle(e.sourceUrl) ?? e.sourceName, text: cut(e.summary!.replace(/\s+/g, " "), 140), url: e.sourceUrl })),
  };
  if (RN_WEB_VIDEOS && !view.videos.length) view.videos = webItems(ctx.data.external.filter(e => e.racketId === r.id && e.sourcePlatform === "YouTube" && e.summary && cleanSummary(e.summary))
    .sort((a, b) => (b.sourceDate ?? b.createdAt).localeCompare(a.sourceDate ?? a.createdAt))).slice(0, RN_VIDEO_MAX).map((e): PdVideo => { const id = ytId(e.sourceUrl, null);
      return { who: e.sourceName, take: SENT_TAKE[e.sentiment as keyof typeof SENT_TAKE] ?? "Mixed", date: day(e.sourceDate ?? e.createdAt), text: sentence(e.summary!.replace(/\s+/g, " ")), url: e.sourceUrl,
        video: id, len: null, pic: id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : r.pic }; });
  if (SIM_WEB && !view.blogs.length) view.blogs = webItems(ctx.data.external.filter(e => e.racketId === r.id && e.sourcePlatform === "Blog" && e.summary && cleanSummary(e.summary))
    .sort((a, b) => (b.sourceDate ?? b.createdAt).localeCompare(a.sourceDate ?? a.createdAt)))
    .map(e => ({ who: e.sourceName, take: SENT_TAKE[e.sentiment as keyof typeof SENT_TAKE] ?? "Mixed", date: day(e.sourceDate ?? e.createdAt), text: sentence(e.summary!.replace(/\s+/g, " ")), url: e.sourceUrl }));
  if (SIM_WEB && !view.tldr) { const s = (full as { reviewSummary?: string | null } | undefined)?.reviewSummary?.trim(); if (s && cleanSummary(s)) view.tldr = writtenTldr(s)?.lead ?? s.replace(/\s+/g, " "); }
  const ld = { "@context": "https://schema.org", "@graph": [crumbs([{ name: catalogLabel, path: catalogPath }, ...(brand ? [{ name: brand.name, path: `/brands/${brand.slug}` }] : []), { name: r.name, path: r.href }])] };
  return <Shell active="rackets"><CommunityFonts/><JsonLd data={ld}/><CommunityPaddle d={view}/></Shell>;
}
