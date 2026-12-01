// PickleballRecs "pop" redesign (owner handoff 2026-11-30, pickleballrecs-handoff.zip): everything closed, opened in place.
// Server only. One card per paddle from data the site already has, no new writing:
//  - photo (the real product photo; the mock's drawings were placeholders), brand, shape, core, the players' "plays like" tag,
//  - loved / mixed / not-for-me counts (the same rows and order as the live home),
//  - Buy it if / Skip it if: the fit card's first strength and catch (db/fit-card/pickleball.json), their short heads,
//  - How it plays: the paddle page's vote boxes (creatorVoteGroups: Control or power, Level, Sweet spot size, Arm comfort, Spin,
//    Feel), compact, every answer with its count (owner 2026-11-30),
//  - the Reddit short line (reddit-roundups.json `short`, 5+ stored posts, never a count), two quoted video reviews, the price.
// The opened card shows only what the mock shows (owner 2026-11-30: "you showing too much").
// All of it is rendered into the page HTML (closed cards included) so search engines read it; opening is client-side only.
import { creatorPagesAll } from "../../lib/thread/creator-data";
import { reviewLists } from "../../lib/thread/creators";
import { creatorVoteGroups } from "../../lib/thread/creator-votes";
import { reviewerGrade, COVER_MIN } from "../../lib/thread/agree-grade";
import { expertPicks } from "../../lib/thread/expert-lists";
import { affiliateTag, amazonSearchLink } from "../../lib/amazon";
import { niche } from "../../lib/niche";
import reviewPoints from "../../db/creators/review-points.json";
import { withoutYear } from "../../lib/brand-name";
import { oneShape } from "../../lib/thread/shape";
import { traitCounts, traitGroup } from "./data";
import type { ThreadRow } from "./ui";
import fitCards from "../../db/fit-card/pickleball.json";
import roundups from "../../db/creators/reddit-roundups.json";
import wrapups from "../../db/creators/reviewer-wrapups.json";

/** One "How it plays" vote box, compact: its title and every answer with its count, most voted first (the paddle page's
 *  "How does it play?" box, the same groups, titles and order; owner 2026-11-30: one % per row hid the rest of the vote). */
export type PopPlay = { key: string; title: string; opts: { label: string; count: number }[] };
/** A compact review row: who, their quote, the length; it plays in the page. */
export type PopVideo = { id: string; who: string; kind: "youtube" | "tiktok"; url: string; video: string | null; noEmbed?: boolean; len: number | null; quote: string };
export type PopCard = {
  id: string; slug: string; href: string; name: string; brand: string; shape: string | null; core: string | null; style: string | null;
  pic: string | null; band: string; pos: number; mix: number; neg: number; line: string | null;
  buy: string | null; skip: string | null; plays: PopPlay[]; reddit: { text: string; mark: string | null } | null;
  videos: PopVideo[]; price: { amount: string | null; shop: string; url: string; rel: string } | null;
  /** The ranking row's opened part (prototypes/04-ranking-page.html): each reviewed point's grade word (agree-grade.ts,
   *  COVER_MIN covering reviews), People like / People warn (the Reddit tags, else the graded points), the expert lists
   *  (outlet and its pick) and how many videos and blogs were read. */
  grades: { label: string; word: string; k: string }[]; like: string[]; warn: string[];
  experts: { outlet: string; pick: string; url: string }[]; counts: { videos: number; blogs: number };
};
export type PopTab = { slug: string; href: string; label: string; ids: string[]; /** paddles on the full list */ n: number; /** player votes behind its paddles */ votes: number };

/** A vote box shows from this many votes (fewer reads as noise on a card). */
const VOTES_MIN = 5;
/** The pastel card bands (the mock's palette); each paddle keeps its own by slug. */
const BANDS = ["#e4dcff", "#ffd9ec", "#e5e7eb", "#c9f5df", "#fff2c2", "#ffe0c7", "#c7f0ea", "#f3e1ff", "#ffe1e1", "#ecf7c7", "#dbe8ff", "#fde68a"];
const bandOf = (slug: string) => { let h = 0; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BANDS[h % BANDS.length]!; };
const REDDIT_MIN = 5, VIDEOS = 2;
/** A fit-card line's short head ("Soft at the kitchen: the plush face …" → "Soft at the kitchen"). */
const head = (t: string) => (t.split(/:\s/)[0] ?? t).trim();
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

type Fit = { strengths?: { t: string }[]; catches?: { t: string }[] };
type Roundup = { headline: string; short?: { text: string; mark?: string }; tags?: { tone: "pos" | "neg"; text: string }[] };
type Point = { label: string; reviews: { review_id: string; stance: "pos" | "mix" | "neg" }[] };

export async function popCards(rows: ThreadRow[], opts: { prices: Record<string, { price: { label: string; url: string; rel: string } | null }>;
  external: { racketId: string; sourcePlatform: string }[] }): Promise<PopCard[]> {
  const site = "pickleball";
  const [pages, tc] = await Promise.all([creatorPagesAll(site), traitCounts().catch(() => null)]);
  const fits = fitCards as unknown as Record<string, Fit>;
  const rds = (roundups as unknown as Record<string, Record<string, Roundup>>)[site] ?? {};
  const wraps = (wrapups as unknown as Record<string, Record<string, { headline?: string }>>)[site] ?? {};
  const groups = creatorVoteGroups(site);
  const pts = (reviewPoints as unknown as Record<string, Record<string, { points: Point[] }>>)[site] ?? {};
  // No stored price: an Amazon search for the name with the site's tag (owner 2026-11-30: every row keeps a Check price button).
  const tag = niche.amazon ? affiliateTag() : "";
  const reddit = new Map<string, number>();
  for (const e of opts.external) if (e.sourcePlatform === "Reddit") reddit.set(e.racketId, (reddit.get(e.racketId) ?? 0) + 1);
  return rows.map(r => {
    const fit = fits[r.slug];
    const plays: PopPlay[] = tc ? groups.flatMap(g => {
      const c = traitGroup(tc, r.id, g.key), opts = g.options.map(([k, l]) => ({ label: l, count: c[k] ?? 0 })).sort((a, b) => b.count - a.count);
      return opts.reduce((n, o) => n + o.count, 0) >= VOTES_MIN ? [{ key: g.key, title: g.title, opts }] : []; }) : [];
    const styleVotes = tc ? traitGroup(tc, r.id, "plays_like") : {}, sv = Object.entries(styleVotes).sort((a, b) => b[1] - a[1])[0];
    const style = sv && sv[1] >= 5 ? ({ control: "Control", all_round: "All-round", power: "Power" } as Record<string, string>)[sv[0]] ?? null : null;
    const rd = (reddit.get(r.id) ?? 0) >= REDDIT_MIN ? rds[r.slug] : undefined;
    const rtext = rd?.short?.text ? cap(rd.short.text) : rd?.headline ?? null;
    const page = pages?.get(r.slug), reviews = page ? reviewLists(page).counted : [];
    const videos: PopVideo[] = reviews.filter(x => x.kind !== "blog" && x.quote).slice(0, VIDEOS).map(x => ({ id: x.id, who: x.creator, kind: x.kind as "youtube" | "tiktok",
      url: x.url, video: x.video ?? null, ...(x.noEmbed ? { noEmbed: true } : {}), len: x.len, quote: x.quote! }));
    const ids = new Set(reviews.map(x => x.id));
    const graded = (pts[r.slug]?.points ?? []).flatMap(q => { const rv = q.reviews.filter(x => ids.has(x.review_id)), split = { pos: 0, mix: 0, neg: 0 };
      for (const x of rv) split[x.stance]++; const g = reviewerGrade(split);
      return g && rv.length >= COVER_MIN ? [{ label: q.label.split(" and ")[0]!, word: g.word, k: g.k, side: g.side }] : []; });
    const like = rd?.tags?.length ? rd.tags.filter(x => x.tone === "pos").map(x => x.text) : graded.filter(x => x.side === "pos").map(x => x.label);
    const warn = rd?.tags?.length ? rd.tags.filter(x => x.tone === "neg").map(x => x.text) : graded.filter(x => x.side !== "pos").map(x => `${x.label} is ${x.word.toLowerCase()}`);
    const experts = expertPicks(site, r.slug).slice(0, 3).map(x => ({ outlet: x.l.outlet, pick: x.label?.trim() || `#${x.position} on its list`, url: x.l.url }));
    const counts = { videos: reviews.filter(x => x.kind !== "blog").length, blogs: reviews.filter(x => x.kind === "blog").length };
    const pr = opts.prices[r.id]?.price ?? (tag ? { label: "", url: amazonSearchLink(withoutYear(r.name), tag, niche.amazon!.marketplace), rel: "sponsored nofollow noopener" } : null), amount = pr ? /\$[\d,.]+/.exec(pr.label)?.[0] ?? null : null;
    const shop = pr ? /amazon\./i.test(pr.url) ? "Amazon" : (() => { try { return new URL(pr.url).hostname.replace(/^www\./, "").split(".")[0]!; } catch { return "Shop"; } })() : "";
    const core = /(\d{1,2}(?:\.\d)?)\s?mm\b/i.exec(r.name)?.[1];
    // The name under the brand line, without the brand ("Selkirk Labs Project …" under "Selkirk" loses "Labs" too).
    const nm = withoutYear(r.name), cut = r.brand && nm.toLowerCase().startsWith(`${r.brand.toLowerCase()} `) ? nm.slice(r.brand.length + 1) : nm, bare = /^labs\s/i.test(cut) ? cut.slice(5) : cut;
    return { id: r.id, slug: r.slug, href: r.href, name: bare, brand: r.brand, shape: oneShape(r.shape), core: core ? `${core}mm` : null, style,
      pic: r.pic, band: bandOf(r.slug), pos: r.pos, mix: r.mix, neg: r.neg, line: r.line ?? wraps[r.slug]?.headline ?? null,
      buy: fit?.strengths?.[0] ? head(fit.strengths[0].t) : null, skip: fit?.catches?.[0] ? head(fit.catches[0].t) : null,
      plays, reddit: rtext ? { text: rtext, mark: rd?.short?.mark && rtext.includes(rd.short.mark) ? rd.short.mark : null } : null,
      videos, price: pr ? { amount, shop: shop === "Amazon" && amount ? "Amazon" : "Check price", url: pr.url, rel: pr.rel } : null,
      grades: graded.map(({ label, word, k }) => ({ label, word, k })), like: like.slice(0, 3), warn: warn.slice(0, 3), experts, counts };
  });
}
