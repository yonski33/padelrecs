// PickleballRecs "pop" creators pages (owner handoff 2026-11-30, prototypes/06-creators.html): server data from the live creator
// pages' own data (reviewers-data.ts, lib/thread/reviewers.ts), nothing new. Real channel pictures (owner 2026-12-01: not the
// mock's initials), no loved % rings, no "we/us", neutral pronouns.
import { creatorPagesAll } from "../../lib/thread/creator-data";
import { reviewLists } from "../../lib/thread/creators";
import { favourites, similarTaste, subsShort, FAVOURITE_MIN_YEAR, type Reviewer } from "../../lib/thread/reviewers";
import { withoutYear } from "../../lib/brand-name";
import { niche } from "../../lib/niche";
import { reviewersData, profileOf } from "./reviewers-data";
import { threadRows } from "./data";

export type CrKind = "youtube" | "blog" | "tiktok";
export type CrCard = { slug: string; name: string; kind: CrKind; avatar: string | null; subs: string | null; subsN: number; n: number;
  pos: number; mix: number; neg: number; agree: number | null; favs: string[];
  latest: { url: string; video: string | null; len: number | null; quote: string; kind: CrKind; noEmbed?: boolean } | null };
export type CrReview = { id: string; date: string; product: string; brandLine: string; pic: string | null; href: string; line: string;
  stance: "pos" | "mix" | "neg"; url: string; video: string | null; len: number | null; kind: CrKind; liked: string | null; flagged: string | null;
  price: { url: string; rel: string } | null };
export type CrFav = { name: string; brand: string; pic: string | null; href: string; line: string; price: { url: string; rel: string } | null };
export type CrPage = { c: CrCard; bio: string | null; topics: string[]; since: string | null; channel: string; links: { label: string; url: string }[];
  favs: CrFav[]; reviews: CrReview[]; similar: { slug: string; name: string; kind: CrKind; avatar: string | null; same: number; shared: number }[];
  top: CrCard[]; loved: string[] };

const SITE = "pickleball";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Selkirk Boomstik ST" under a "SELKIRK" line → "Boomstik ST" (the mock shows the brand once). */
const model = (name: string, brand: string) => { const n = withoutYear(name); return brand && n.toLowerCase().startsWith(`${brand.toLowerCase()} `) ? n.slice(brand.length + 1) : n; };
const day = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${MONTHS[+m[2]! - 1]} ${+m[3]!}` : ""; };

function card(rv: Reviewer, d: Awaited<ReturnType<typeof reviewersData>>, brandOf: (slug: string) => string): CrCard {
  const pf = profileOf(rv.slug), last = [...rv.reviews].sort((a, b) => b.date.localeCompare(a.date))[0];
  return { slug: rv.slug, name: rv.name, kind: rv.kind, avatar: pf?.avatar ?? null, subs: rv.kind === "youtube" ? subsShort(pf?.subs) : null, subsN: pf?.subs ?? 0,
    n: rv.n, pos: rv.pos, mix: rv.mix, neg: rv.neg, agree: rv.agree,
    favs: favourites(rv, d.takes, 3, FAVOURITE_MIN_YEAR[niche.id]).map(f => `${brandOf(f.productSlug)} ${model(f.productName, brandOf(f.productSlug))}`.trim()),
    latest: last ? { url: last.url, video: last.video, len: last.len, quote: last.line, kind: last.kind } : null };
}

async function base() {
  const [d, { bySlug }] = await Promise.all([reviewersData(), threadRows()]);
  const brandOf = (slug: string) => (bySlug.get(slug)?.brand ?? "").toUpperCase();
  return { d, bySlug, brandOf };
}

export async function popCreatorList(): Promise<CrCard[]> {
  const { d, brandOf } = await base();
  return d.list.map(rv => card(rv, d, brandOf));
}

export async function popCreator(slug: string): Promise<CrPage | null> {
  const { d, bySlug, brandOf } = await base();
  const rv = d.list.find(r => r.slug === slug); if (!rv) return null;
  const pf = profileOf(slug);
  // Each review's "what they liked / what they flagged": the paddle creator pages' summed-up review (stood out / trade-off).
  const pages = await creatorPagesAll(SITE), sum = new Map<string, { stood: string | null; trade: string | null }>();
  for (const p of pages?.values() ?? []) for (const x of reviewLists(p).counted) sum.set(x.id, { stood: x.stood, trade: x.trade });
  const reviews: CrReview[] = [...rv.reviews].sort((a, b) => b.date.localeCompare(a.date)).map(r => { const p = d.product(r.productSlug)!;
    return { id: r.id, date: day(r.date), product: model(r.productName, brandOf(r.productSlug)), brandLine: [brandOf(r.productSlug), p.shape].filter(Boolean).join(" · "), pic: p.pic, href: p.href,
      line: r.line, stance: r.stance, url: r.url, video: r.video, len: r.len, kind: r.kind, liked: sum.get(r.id)?.stood ?? null, flagged: sum.get(r.id)?.trade ?? null,
      price: d.price(r.productSlug, r.productName) }; });
  const favs: CrFav[] = favourites(rv, d.takes, 3, FAVOURITE_MIN_YEAR[niche.id]).map(f => { const p = d.product(f.productSlug)!;
    return { name: model(f.productName, brandOf(f.productSlug)), brand: brandOf(f.productSlug), pic: p.pic, href: p.href, line: f.line, price: d.price(f.productSlug, f.productName) }; });
  const similar = similarTaste(rv, d.list).map(s => ({ slug: s.reviewer.slug, name: s.reviewer.name, kind: s.reviewer.kind, avatar: profileOf(s.reviewer.slug)?.avatar ?? null, same: s.same, shared: s.shared }));
  const top = d.list.filter(r => r.slug !== slug).slice(0, 4).map(r => card(r, d, brandOf));
  // "Paddles they loved": their loved paddles that are on the catalogue, newest review first.
  const loved = [...new Set(rv.reviews.filter(r => r.stance === "pos").sort((a, b) => b.date.localeCompare(a.date)).map(r => r.productSlug))].filter(s => bySlug.has(s));
  return { c: card(rv, d, brandOf), bio: pf?.bio ?? null, topics: pf?.topics ?? [], since: rv.since, channel: pf?.channel ?? rv.channel,
    links: [...(pf?.site && pf.site !== (pf?.channel ?? rv.channel) ? [{ label: "Website", url: pf.site }] : []), ...(pf?.links ?? [])], favs, reviews, similar, top, loved };
}
