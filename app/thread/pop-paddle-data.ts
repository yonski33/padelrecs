// PickleballRecs "pop" paddle page data (owner handoff 2026-11-30, prototypes/02-paddle-page.html). Server only; everything
// from data the site already has: the paddle's row, review points (reviewers' grade and written sentence per point), the vote
// boxes, the Reddit roundup (5+ posts, never a count), the counted reviews, shop prices, rankings, and similar paddles.
import { creatorPagesAll } from "../../lib/thread/creator-data";
import { reviewLists, shortShop } from "../../lib/thread/creators";
import { reviewerGrade, COVER_MIN } from "../../lib/thread/agree-grade";
import { traitGroupsFor } from "../../lib/thread/traits";
import { withoutYear } from "../../lib/brand-name";
import { oneShape } from "../../lib/thread/shape";
import { traitCounts, traitGroup } from "./data";
import type { ThreadRow } from "./ui";
import type { ThreadRanking } from "./rankings-data";
import type { PopCard } from "./pop-data";
import reviewPoints from "../../db/creators/review-points.json";
import roundups from "../../db/creators/reddit-roundups.json";
import fitCards from "../../db/fit-card/pickleball.json";
import { niche } from "../../lib/niche";

export type PdVote = { label: string; count: number }[];
export type PdHip = { label: string; grade: string | null; vote: PdVote | null; quote: string | null; mark: string | null };
export type PdReview = { id: string; who: string; kind: "youtube" | "blog" | "tiktok"; date: string; stance: "pos" | "mix" | "neg";
  quote: string | null; plus: string | null; minus: string | null; url: string; video: string | null; len: number | null; noEmbed?: boolean };
export type PdSimilar = { c: PopCard; plus: string | null; minus: string | null; bars: { label: string; vote: PdVote }[] };
export type PdRanked = { label: string; href: string; rank: number; n: number; top: { name: string; href: string; pct: number | null; me: boolean }[] };
export type PopPaddle = {
  c: PopCard; lineup: { id: string; name: string; href: string; pic: string | null; band: string; me: boolean }[];
  rankTag: string | null; brandLine: string; title: [string, string]; tags: string[];
  reviewers: { loved: number; mixed: number; not: number; total: number };
  buy: string[]; skip: string[]; hip: PdHip[]; reddit: { date: string | null; head: string; text: string; marks: string[] } | null;
  reviews: PdReview[]; shops: { shop: string; price: string; url: string; rel: string; low: boolean }[]; ranked: PdRanked[]; similar: PdSimilar[];
};

// The site's own data (SkinRecs uses this page too since #853; a fixed "pickleball" here left its YouTube and blog
// summaries, review points and Reddit roundup empty). The vote-box maps below are PickleballRecs' and SkinRecs' own.
const SITE = niche.id, PB = SITE === "pickleball", REDDIT_MIN = 5;
/** Review point → its vote box (creator-page.tsx PB_POINT_VOTES / SKIN_POINT_VOTES); Resets has none. */
const POINT_BOX: Record<string, string> = PB ? { spin: "spin", power: "pop", sweet: "sweet_spot", comfort: "arm" }
  : SITE === "skin" ? { gentle: "irritation", makeup: "makeup" } : {};
/** Boxes the table shows without a reviewer point (the mock's Arm comfort and Feel rows). */
const EXTRA: [string, string][] = PB ? [["arm", "Arm comfort"], ["feel", "Feel"]] : [];
/** The "good" answer per box, for the vs lines on the similar cards. */
const GOOD: Record<string, [string, string, string]> = { spin: ["lots", "More spin", "Less spin"], pop: ["high", "More pop", "Less pop"],
  sweet_spot: ["big", "Bigger sweet spot", "Smaller sweet spot"], arm: ["very", "More arm friendly", "Less arm friendly"], feel: ["soft", "Softer feel", "Firmer feel"] };
/** A listing's size in ml ("100 ml", "8.1 Fl Oz", "3.38 oz"), or null. */
const sizeMl = (t: string | null | undefined) => { const m = /(\d+(?:\.\d+)?)\s*(ml|fl\.?\s*oz|oz)\b/i.exec(t ?? ""); if (!m) return null;
  const n = Number(m[1]); return /ml/i.test(m[2]!) ? n : n * 29.57; };
/** Read under 24 hours ago. */
const fresh = (at: string | null | undefined) => { const t = at ? Date.parse(at) : NaN; return Number.isFinite(t) && Date.now() - t < 24 * 3600e3; };
const head = (t: string) => (t.split(/:\s/)[0] ?? t).trim();
const usd = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
type Point = { key: string; label: string; line: string; sentence?: string; mark?: string; reviews: { review_id: string; stance: "pos" | "mix" | "neg" }[] };
type Roundup = { at: string | null; headline: string; paras: string[]; highlights: { text: string }[] };

export async function popPaddle(r: ThreadRow, card: PopCard, o: { all: ThreadRow[]; lists: ThreadRanking[]; cards: Map<string, PopCard>;
  external: { racketId: string; sourcePlatform: string }[] }): Promise<PopPaddle> {
  const [pages, tc] = await Promise.all([creatorPagesAll(SITE), traitCounts().catch(() => null)]);
  const groups = traitGroupsFor(SITE);
  const box = (id: string, key: string): PdVote | null => { const g = groups.find(x => x.key === key); if (!g || !tc) return null;
    const c = traitGroup(tc, id, key), v = g.options.map(([k, l]) => ({ label: l, count: c[k] ?? 0 })).sort((a, b) => b.count - a.count);
    return v.reduce((s, x) => s + x.count, 0) >= 5 ? v : null; };
  const share = (id: string, key: string) => { const g = groups.find(x => x.key === key); if (!g || !tc) return null; const c = traitGroup(tc, id, key);
    const n = g.options.reduce((s, [k]) => s + (c[k] ?? 0), 0); return n >= 20 ? (c[GOOD[key]![0]] ?? 0) / n : null; };
  const page = pages?.get(r.slug), counted = page ? reviewLists(page).counted : [], ids = new Set(counted.map(x => x.id));
  // How it plays: each reviewed point (grade, sentence, its vote box), then the boxes without a point.
  const pts = ((reviewPoints as unknown as Record<string, Record<string, { points: Point[] }>>)[SITE]?.[r.slug]?.points ?? []);
  const hip: PdHip[] = pts.flatMap(p => { const rv = p.reviews.filter(x => ids.has(x.review_id)), s = { pos: 0, mix: 0, neg: 0 };
    for (const x of rv) s[x.stance]++; const g = rv.length >= COVER_MIN ? reviewerGrade(s) : null;
    return g ? [{ label: p.label.replace(" and ", " & "), grade: g.word, vote: POINT_BOX[p.key] ? box(r.id, POINT_BOX[p.key]!) : null,
      quote: p.sentence ?? p.line, mark: p.sentence && p.mark ? p.mark : null }] : []; });
  const usedBoxes = new Set(pts.map(p => POINT_BOX[p.key]).filter(Boolean));
  for (const [k, label] of EXTRA) if (!usedBoxes.has(k)) { const v = box(r.id, k); if (v) hip.push({ label, grade: null, vote: v, quote: null, mark: null }); }
  const rd = o.external.filter(e => e.racketId === r.id && e.sourcePlatform === "Reddit").length >= REDDIT_MIN
    ? (roundups as unknown as Record<string, Record<string, Roundup>>)[SITE]?.[r.slug] : undefined;
  const fit = PB ? (fitCards as unknown as Record<string, { strengths?: { t: string }[]; catches?: { t: string }[] }>)[r.slug] : undefined;
  const reviewers = { loved: counted.filter(x => x.stance === "pos").length, mixed: counted.filter(x => x.stance === "mix").length, not: counted.filter(x => x.stance === "neg").length, total: counted.length };
  // Rankings this paddle is on, best place first; the hero's "#1 FOR SPIN" is the best of them.
  const loved = (x: ThreadRow | undefined) => { if (!x) return null; const n = x.pos + x.mix + x.neg; return n ? Math.round(x.pos / n * 100) : null; };
  const byId = new Map(o.all.map(x => [x.id, x]));
  const ranked: PdRanked[] = o.lists.filter(l => !l.kids).flatMap(l => { const i = l.ids.indexOf(r.id); return i < 0 ? [] : [{ label: l.label, href: l.href, rank: i + 1, n: l.ids.length,
    top: l.ids.slice(0, Math.max(5, Math.min(i + 1, 10))).slice(0, 5).map(id => { const x = byId.get(id); return { name: x ? withoutYear(x.name) : id, href: x?.href ?? "#", pct: loved(x), me: id === r.id }; }) }]; })
    .sort((a, b) => a.rank - b.rank).slice(0, 3);
  const best = ranked[0], rankTag = best ? `#${best.rank} ${best.label.replace(/^best\s+/i, "").replace(/\s+paddles$/i, "").toUpperCase()}` : null;
  const shape = oneShape(r.shape), brandLine = [r.brand.toUpperCase(), card.style?.toUpperCase(), shape?.toUpperCase()].filter(Boolean).join(" · ");
  const words = card.name.split(" "), tail = words.length > 1 ? words.pop()! : "";
  // Amazon first, whatever the others charge (owner 2026-11-25, again 2026-12-03: the site's only affiliate), then the 3
  // cheapest others; "Lowest" marks one shop at the lowest price (Amazon on a tie), not the first row.
  // Amazon's price shows only when it is under a day old (Amazon's rule) and for the same size as the other shops' (owner
  // 2026-12-03: an 8.1 oz Amazon listing at $13.50 next to $9 for 100 ml); otherwise its row says "Check price" with no price.
  const all = (page?.prices?.offers ?? []).filter(x => x.inStock).sort((a, b) => a.price - b.price);
  const amz = all.find(x => x.shop === "Amazon"), others = all.filter(x => x !== amz);
  const ref = others.map(x => sizeMl(x.edition ?? x.title)).find(v => v != null) ?? null, amzMl = amz ? sizeMl(amz.edition ?? amz.title) : null;
  const amzPriced = !!amz && fresh(amz.checkedAt) && (ref == null || amzMl == null || Math.abs(amzMl - ref) <= ref * 0.1);
  const priced = [...(amz && amzPriced ? [amz] : []), ...others].sort((a, b) => a.price - b.price), min = priced[0]?.price;
  const lowest = amz && amzPriced && amz.price === min ? amz : priced[0];
  const offers = [...(amz ? [amz] : []), ...others.slice(0, 3)]
    .map(x => ({ shop: shortShop(x.shop), price: x === amz && !amzPriced ? "" : usd(x.price), url: x.url,
      rel: x.affiliate || x.shop === "Amazon" ? "sponsored nofollow noopener" : "nofollow noopener", low: x === lowest && priced.length > 1 }));
  // The same brand's current paddles (the mock's "SIX ZERO LINE-UP").
  const lineup = o.all.filter(x => x.brand === r.brand && x.current !== false).sort((a, b) => b.pos - a.pos).slice(0, 6)
    .map(x => ({ id: x.id, name: o.cards.get(x.id)?.name ?? withoutYear(x.name), href: x.href, pic: x.pic, band: o.cards.get(x.id)?.band ?? "#fff", me: x.id === r.id }));
  if (!lineup.some(x => x.me)) lineup.unshift({ id: r.id, name: card.name, href: r.href, pic: r.pic, band: card.band, me: true });
  // Also weighing: the most loved current paddles of the same shape, each with what it does better and worse (vote shares).
  const sims = o.all.filter(x => x.id !== r.id && x.current !== false && (!shape || oneShape(x.shape) === shape)).sort((a, b) => b.pos - a.pos).slice(0, 4);
  const similar: PdSimilar[] = sims.flatMap(x => { const c = o.cards.get(x.id); if (!c) return [];
    const d = Object.keys(GOOD).flatMap(k => { const a = share(x.id, k), b = share(r.id, k); return a != null && b != null ? [[k, a - b] as const] : []; }).sort((p, q) => q[1] - p[1]);
    const up = d[0] && d[0][1] >= 0.08 ? `+ ${GOOD[d[0][0]]![1]}` : null, dn = d.length && d[d.length - 1]![1] <= -0.08 ? `− ${GOOD[d[d.length - 1]![0]]![2]}` : null;
    return [{ c, plus: up, minus: dn, bars: (["spin", "pop", "plays_like"] as const).flatMap(k => { const v = box(x.id, k); return v ? [{ label: k === "pop" ? "Power" : k === "plays_like" ? "Plays like" : "Spin", vote: v }] : []; }) }]; });
  return { c: card, lineup, rankTag, brandLine, title: [words.join(" "), tail], tags: [card.style, card.core && `${card.core} core`, shape && `${shape} shape`].filter((x): x is string => !!x),
    reviewers, buy: (fit?.strengths ?? []).slice(0, 3).map(x => head(x.t)), skip: (fit?.catches ?? []).slice(0, 3).map(x => head(x.t)), hip,
    reddit: rd?.paras?.[0] ? { date: rd.at, head: rd.headline, text: rd.paras[0], marks: rd.highlights.map(h => h.text).filter(h => rd.paras[0]!.includes(h)) } : null,
    reviews: counted.map(x => ({ id: x.id, who: x.creator, kind: x.kind, date: x.date, stance: x.stance, quote: x.quote, plus: x.stood, minus: x.trade, url: x.url, video: x.video ?? null, len: x.len, ...(x.noEmbed ? { noEmbed: true } : {}) })),
    shops: offers, ranked, similar };
}
