// PickleballRecs "pop" redesign (owner handoff 2026-11-30, pickleballrecs-handoff.zip): everything closed, opened in place.
// Server only. One card per paddle from data the site already has, no new writing:
//  - photo (the real product photo; the mock's drawings were placeholders), brand, shape, core, the players' "plays like" tag,
//  - loved / mixed / not-for-me counts (the same rows and order as the live home),
//  - Buy it if / Skip it if: the fit card's strengths and catches (db/fit-card/pickleball.json), their short heads,
//  - How it plays: the vote boxes the site really has (spin, pop, sweet spot, arm, feel, durability), the top answer and the
//    3-part split, each only from PLAYERS_MIN votes (owner 2026-11-30: drop what we don't have, show what we do),
//  - the written Reddit roundup (5+ stored posts, never a count), the reviewers' videos and blogs, the price, Ranked in.
// All of it is rendered into the page HTML (closed cards included) so search engines read it; opening is client-side only.
import { creatorPagesAll } from "../../lib/thread/creator-data";
import { reviewLists } from "../../lib/thread/creators";
import { thumbOf } from "../../lib/thread/web-sources";
import { PLAYERS_MIN } from "../../lib/thread/agree-grade";
import { traitGroupsFor } from "../../lib/thread/traits";
import { withoutYear } from "../../lib/brand-name";
import { oneShape } from "../../lib/thread/shape";
import { traitCounts, traitGroup } from "./data";
import type { ThreadRow } from "./ui";
import type { ThreadRanking } from "./rankings-data";
import fitCards from "../../db/fit-card/pickleball.json";
import roundups from "../../db/creators/reddit-roundups.json";
import wrapups from "../../db/creators/reviewer-wrapups.json";

export type PopTone = "pos" | "mix" | "neg" | "n1" | "n2" | "n3";
export type PopPlay = { key: string; label: string; top: string; pct: number; parts: { label: string; count: number; tone: PopTone }[] };
export type PopVideo = { id: string; who: string; kind: "youtube" | "blog" | "tiktok"; stance: "pos" | "mix" | "neg"; url: string; video: string | null;
  thumb: string | null; noEmbed?: boolean; date: string; len: number | null; quote: string | null; plus: string | null; minus: string | null };
export type PopCard = {
  id: string; slug: string; href: string; name: string; brand: string; shape: string | null; core: string | null; style: string | null;
  pic: string | null; band: string; pos: number; mix: number; neg: number; line: string | null;
  buy: string[]; skip: string[]; plays: PopPlay[]; reddit: { head: string; text: string; marks: string[] } | null;
  videos: PopVideo[]; price: { label: string; url: string; rel: string } | null; ranked: { label: string; href: string; rank: number }[];
};
export type PopTab = { slug: string; href: string; label: string; ids: string[] };

/** The vote boxes "How it plays" shows, in order, and what each row is called (pickleball's trait groups). */
const PLAY_ROWS: [string, string][] = [["spin", "Spin"], ["pop", "Power"], ["sweet_spot", "Sweet spot"], ["arm", "Arm comfort"], ["feel", "Feel"], ["durability", "Durability"]];
/** Which answer of each box reads as good, middling, poor (the bar's colours). Feel has no good end: soft/medium/hard stay neutral-ordered. */
const TONES: Record<string, Record<string, PopTone>> = {
  spin: { lots: "pos", some: "mix", little: "neg" }, pop: { high: "pos", medium: "mix", low: "neg" }, sweet_spot: { big: "pos", medium: "mix", small: "neg" },
  arm: { very: "pos", somewhat: "mix", not_really: "neg" }, feel: { soft: "n1", medium: "n2", hard: "n3" }, durability: { holds_up: "pos", average: "mix", wears_fast: "neg" } };
/** The pastel card bands (the mock's palette); each paddle keeps its own by slug. */
const BANDS = ["#e4dcff", "#ffd9ec", "#e5e7eb", "#c9f5df", "#fff2c2", "#ffe0c7", "#c7f0ea", "#f3e1ff", "#ffe1e1", "#ecf7c7", "#dbe8ff", "#fde68a"];
const bandOf = (slug: string) => { let h = 0; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BANDS[h % BANDS.length]!; };
const REDDIT_MIN = 5, VIDEOS = 4;
/** Cards past this many (in the home order) open with the summary, Buy/Skip and votes only; the Reddit summary and the
 *  reviews stay on their full page, which keeps the wall light. */
const FULL = 40;
/** A fit-card line's short head ("Soft at the kitchen: the plush face …" → "Soft at the kitchen"). */
const head = (t: string) => (t.split(/:\s/)[0] ?? t).trim();

type Fit = { strengths?: { t: string }[]; catches?: { t: string }[] };
type Roundup = { headline: string; paras: string[]; highlights: { text: string }[] };

export async function popCards(rows: ThreadRow[], opts: { prices: Record<string, { price: PopCard["price"] }>; lists: ThreadRanking[];
  external: { racketId: string; sourcePlatform: string }[] }): Promise<PopCard[]> {
  const site = "pickleball";
  const [pages, tc] = await Promise.all([creatorPagesAll(site), traitCounts().catch(() => null)]);
  const fits = fitCards as unknown as Record<string, Fit>;
  const rds = (roundups as unknown as Record<string, Record<string, Roundup>>)[site] ?? {};
  const wraps = (wrapups as unknown as Record<string, Record<string, { headline?: string }>>)[site] ?? {};
  const groups = traitGroupsFor(site);
  const reddit = new Map<string, number>();
  for (const e of opts.external) if (e.sourcePlatform === "Reddit") reddit.set(e.racketId, (reddit.get(e.racketId) ?? 0) + 1);
  // The top FULL by the wall's own first order (most loved, then most opinions; useRacketList's home sort).
  const fullIds = new Set([...rows].sort((a, b) => b.pos - a.pos || (b.pos + b.mix + b.neg) - (a.pos + a.mix + a.neg)).slice(0, FULL).map(r => r.id));
  return rows.map(r => {
    const full = fullIds.has(r.id);
    const fit = fits[r.slug];
    const plays: PopPlay[] = tc ? PLAY_ROWS.flatMap(([key, label]) => {
      const g = groups.find(x => x.key === key); if (!g) return [];
      const c = traitGroup(tc, r.id, key), n = g.options.reduce((s, [k]) => s + (c[k] ?? 0), 0);
      if (n < PLAYERS_MIN) return [];
      const ORDER: PopTone[] = ["pos", "n1", "mix", "n2", "neg", "n3"];
      const parts = g.options.map(([k, l]) => ({ label: l, count: c[k] ?? 0, tone: TONES[key]?.[k] ?? ("mix" as PopTone) })).sort((a, b) => ORDER.indexOf(a.tone) - ORDER.indexOf(b.tone));
      const best = [...parts].sort((a, b) => b.count - a.count)[0]!;
      return [{ key, label, top: best.label, pct: Math.round(best.count / n * 100), parts }]; }) : [];
    const styleVotes = tc ? traitGroup(tc, r.id, "plays_like") : {}, sv = Object.entries(styleVotes).sort((a, b) => b[1] - a[1])[0];
    const style = sv && sv[1] >= 5 ? ({ control: "Control", all_round: "All-round", power: "Power" } as Record<string, string>)[sv[0]] ?? null : null;
    const rd = full && (reddit.get(r.id) ?? 0) >= REDDIT_MIN ? rds[r.slug] : undefined;
    const page = full ? pages?.get(r.slug) : undefined, reviews = page ? reviewLists(page).counted : [];
    const videos: PopVideo[] = [...reviews].sort((a, b) => Number(!!b.quote) - Number(!!a.quote) || Number(b.kind === "youtube") - Number(a.kind === "youtube"))
      .slice(0, VIDEOS).map(x => ({ id: x.id, who: x.creator, kind: x.kind, stance: x.stance, url: x.url, video: x.video ?? null,
        thumb: x.kind === "youtube" ? thumbOf(x.url) : x.cover ?? null, ...(x.noEmbed ? { noEmbed: true } : {}), date: x.date, len: x.len,
        quote: x.quote, plus: x.stood, minus: x.trade }));
    const ranked = opts.lists.flatMap(l => { const i = l.ids.indexOf(r.id); return i >= 0 && i < 10 ? [{ label: l.label, href: l.href, rank: i + 1 }] : []; })
      .sort((a, b) => a.rank - b.rank).slice(0, 4);
    const core = /(\d{1,2}(?:\.\d)?)\s?mm\b/i.exec(r.name)?.[1];
    const nm = withoutYear(r.name), bare = r.brand && nm.toLowerCase().startsWith(`${r.brand.toLowerCase()} `) ? nm.slice(r.brand.length + 1) : nm;
    return { id: r.id, slug: r.slug, href: r.href, name: bare, brand: r.brand, shape: oneShape(r.shape), core: core ? `${core}mm` : null, style,
      pic: r.pic, band: bandOf(r.slug), pos: r.pos, mix: r.mix, neg: r.neg, line: r.line ?? wraps[r.slug]?.headline ?? null,
      buy: (fit?.strengths ?? []).slice(0, 3).map(x => head(x.t)), skip: (fit?.catches ?? []).slice(0, 3).map(x => head(x.t)),
      plays, reddit: rd?.paras?.[0] ? { head: rd.headline, text: rd.paras[0], marks: rd.highlights.map(h => h.text).filter(h => rd.paras[0]!.includes(h)) } : null,
      videos, price: opts.prices[r.id]?.price ?? null, ranked };
  });
}
