// PickleballRecs "pop" redesign (owner handoff 2026-11-30, pickleballrecs-handoff.zip): everything closed, opened in place.
// Server only. One card per paddle from data the site already has, no new writing:
//  - photo (the real product photo; the mock's drawings were placeholders), brand, shape, core, the players' "plays like" tag,
//  - loved / mixed / not-for-me counts (the same rows and order as the live home),
//  - Buy it if / Skip it if: the fit card's first strength and catch (db/fit-card/pickleball.json), their short heads,
//  - How it plays: the mock's "% of players who …" rows from the vote boxes the site has (spin, pop, sweet spot, arm, durability;
//    no Control, owner 2026-11-30), each only from PLAYERS_MIN votes,
//  - the Reddit short line (reddit-roundups.json `short`, 5+ stored posts, never a count), two quoted video reviews, the price.
// The opened card shows only what the mock shows (owner 2026-11-30: "you showing too much").
// All of it is rendered into the page HTML (closed cards included) so search engines read it; opening is client-side only.
import { creatorPagesAll } from "../../lib/thread/creator-data";
import { reviewLists } from "../../lib/thread/creators";
import { PLAYERS_MIN } from "../../lib/thread/agree-grade";
import { traitGroupsFor } from "../../lib/thread/traits";
import { withoutYear } from "../../lib/brand-name";
import { oneShape } from "../../lib/thread/shape";
import { traitCounts, traitGroup } from "./data";
import type { ThreadRow } from "./ui";
import fitCards from "../../db/fit-card/pickleball.json";
import roundups from "../../db/creators/reddit-roundups.json";
import wrapups from "../../db/creators/reviewer-wrapups.json";

/** One "How it plays" row: the share of voters who gave the good answer ("% of players who say lots of spin"). */
export type PopPlay = { key: string; label: string; who: string; pct: number };
/** A compact review row: who, their quote, the length; it plays in the page. */
export type PopVideo = { id: string; who: string; kind: "youtube" | "tiktok"; url: string; video: string | null; noEmbed?: boolean; len: number | null; quote: string };
export type PopCard = {
  id: string; slug: string; href: string; name: string; brand: string; shape: string | null; core: string | null; style: string | null;
  pic: string | null; band: string; pos: number; mix: number; neg: number; line: string | null;
  buy: string | null; skip: string | null; plays: PopPlay[]; reddit: { text: string; mark: string | null } | null;
  videos: PopVideo[]; price: { amount: string | null; shop: string; url: string; rel: string } | null;
};
export type PopTab = { slug: string; href: string; label: string; ids: string[] };

/** The mock's five rows, from the vote boxes the site has (owner 2026-11-30: no Control, we have no vote for it): the box,
 *  its good answer, the row name and the "% of players who …" words. */
const PLAY_ROWS: [string, string, string, string][] = [["spin", "lots", "Spin", "say lots of spin"], ["pop", "high", "Power", "say high pop"],
  ["sweet_spot", "big", "Sweet spot", "say it is big"], ["arm", "very", "Arm comfort", "say very arm friendly"], ["durability", "holds_up", "Durability", "say it holds up well"]];
/** The pastel card bands (the mock's palette); each paddle keeps its own by slug. */
const BANDS = ["#e4dcff", "#ffd9ec", "#e5e7eb", "#c9f5df", "#fff2c2", "#ffe0c7", "#c7f0ea", "#f3e1ff", "#ffe1e1", "#ecf7c7", "#dbe8ff", "#fde68a"];
const bandOf = (slug: string) => { let h = 0; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BANDS[h % BANDS.length]!; };
const REDDIT_MIN = 5, VIDEOS = 2;
/** A fit-card line's short head ("Soft at the kitchen: the plush face …" → "Soft at the kitchen"). */
const head = (t: string) => (t.split(/:\s/)[0] ?? t).trim();
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

type Fit = { strengths?: { t: string }[]; catches?: { t: string }[] };
type Roundup = { headline: string; short?: { text: string; mark?: string } };

export async function popCards(rows: ThreadRow[], opts: { prices: Record<string, { price: { label: string; url: string; rel: string } | null }>;
  external: { racketId: string; sourcePlatform: string }[] }): Promise<PopCard[]> {
  const site = "pickleball";
  const [pages, tc] = await Promise.all([creatorPagesAll(site), traitCounts().catch(() => null)]);
  const fits = fitCards as unknown as Record<string, Fit>;
  const rds = (roundups as unknown as Record<string, Record<string, Roundup>>)[site] ?? {};
  const wraps = (wrapups as unknown as Record<string, Record<string, { headline?: string }>>)[site] ?? {};
  const groups = traitGroupsFor(site);
  const reddit = new Map<string, number>();
  for (const e of opts.external) if (e.sourcePlatform === "Reddit") reddit.set(e.racketId, (reddit.get(e.racketId) ?? 0) + 1);
  return rows.map(r => {
    const fit = fits[r.slug];
    const plays: PopPlay[] = tc ? PLAY_ROWS.flatMap(([key, good, label, who]) => {
      const g = groups.find(x => x.key === key); if (!g) return [];
      const c = traitGroup(tc, r.id, key), n = g.options.reduce((s, [k]) => s + (c[k] ?? 0), 0);
      return n >= PLAYERS_MIN ? [{ key, label, who, pct: Math.round((c[good] ?? 0) / n * 100) }] : []; }) : [];
    const styleVotes = tc ? traitGroup(tc, r.id, "plays_like") : {}, sv = Object.entries(styleVotes).sort((a, b) => b[1] - a[1])[0];
    const style = sv && sv[1] >= 5 ? ({ control: "Control", all_round: "All-round", power: "Power" } as Record<string, string>)[sv[0]] ?? null : null;
    const rd = (reddit.get(r.id) ?? 0) >= REDDIT_MIN ? rds[r.slug] : undefined;
    const rtext = rd?.short?.text ? cap(rd.short.text) : rd?.headline ?? null;
    const page = pages?.get(r.slug), reviews = page ? reviewLists(page).counted : [];
    const videos: PopVideo[] = reviews.filter(x => x.kind !== "blog" && x.quote).slice(0, VIDEOS).map(x => ({ id: x.id, who: x.creator, kind: x.kind as "youtube" | "tiktok",
      url: x.url, video: x.video ?? null, ...(x.noEmbed ? { noEmbed: true } : {}), len: x.len, quote: x.quote! }));
    const pr = opts.prices[r.id]?.price ?? null, amount = pr ? /\$[\d,.]+/.exec(pr.label)?.[0] ?? null : null;
    const shop = pr ? /amazon\./i.test(pr.url) ? "Amazon" : (() => { try { return new URL(pr.url).hostname.replace(/^www\./, "").split(".")[0]!; } catch { return "Shop"; } })() : "";
    const core = /(\d{1,2}(?:\.\d)?)\s?mm\b/i.exec(r.name)?.[1];
    const nm = withoutYear(r.name), bare = r.brand && nm.toLowerCase().startsWith(`${r.brand.toLowerCase()} `) ? nm.slice(r.brand.length + 1) : nm;
    return { id: r.id, slug: r.slug, href: r.href, name: bare, brand: r.brand, shape: oneShape(r.shape), core: core ? `${core}mm` : null, style,
      pic: r.pic, band: bandOf(r.slug), pos: r.pos, mix: r.mix, neg: r.neg, line: r.line ?? wraps[r.slug]?.headline ?? null,
      buy: fit?.strengths?.[0] ? head(fit.strengths[0].t) : null, skip: fit?.catches?.[0] ? head(fit.catches[0].t) : null,
      plays, reddit: rtext ? { text: rtext, mark: rd?.short?.mark && rtext.includes(rd.short.mark) ? rd.short.mark : null } : null,
      videos, price: pr ? { amount, shop: shop === "Amazon" ? "Amazon" : "Check price", url: pr.url, rel: pr.rel } : null };
  });
}
