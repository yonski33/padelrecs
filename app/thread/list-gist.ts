// The +/− quick look on PickleballRecs ranking rows (owner OK 2026-11-29, the ZipRecs idea; layout from the owner's mock the
// same day). Server only, from data the site already has. Laid out as:
//  - why: one line on why the paddle sits where it does on THIS list (db/creators/rank-why.json, API batch 2026-11-29,
//    code-checked); left out where none is stored,
//  - The short version: the reviewers' written summary (reviewer-wrapups.json) with its own marked phrases, then
//    People like / People warn: the Reddit roundup's +/- tags (5+ posts), else the graded points (agree-grade.ts),
//  - Forums & Reddit: the written roundup headline and first paragraph, marked; only from 5+ stored posts, never a count,
//  - Expert lists (outlet · its pick) and Reviewers rate it (each point's grade word, COVER_MIN covering reviews),
//  - every counted review as a card (quote, + what stood out, − the trade-off), in a sideways row.
// Empty parts are left out; a paddle with nothing to show gets no gist at all.
import { reviewerGrade, COVER_MIN } from "../../lib/thread/agree-grade";
import { creatorPagesAll } from "../../lib/thread/creator-data";
import { reviewLists, type ReviewEntry } from "../../lib/thread/creators";
import { expertPicks } from "../../lib/thread/expert-lists";
import { thumbOf } from "../../lib/thread/web-sources";
import reviewPoints from "../../db/creators/review-points.json";
import roundups from "../../db/creators/reddit-roundups.json";
import wrapups from "../../db/creators/reviewer-wrapups.json";
import rankWhy from "../../db/creators/rank-why.json";

export type Marked = { text: string; marks: string[] };
export type GistRate = { label: string; word: string; k: string };
export type GistCard = { id: string; who: string; kind: "youtube" | "blog" | "tiktok"; stance: "pos" | "mix" | "neg"; url: string;
  thumb: string | null; video: string | null; noEmbed?: boolean; date: string; len: number | null;
  quote: string | null; plus: string | null; minus: string | null };
export type Gist = { why: string | null; short: Marked | null; like: string[]; warn: string[];
  reddit: (Marked & { head: string }) | null; experts: { outlet: string; pick: string }[]; rates: GistRate[]; cards: GistCard[] };

/** Reddit posts needed before the gist says anything about Reddit (the product page's REDDIT_MIN_POSTS). */
const REDDIT_MIN = 5;
const firstSentence = (t: string) => t.split(/(?<=[.!?])\s+(?=[A-Z])/)[0] ?? t;
type Point = { key: string; label: string; reviews: { review_id: string; stance: "pos" | "mix" | "neg" }[] };
type Roundup = { headline: string; paras: string[]; tags: { tone: "pos" | "neg"; text: string }[]; highlights: { text: string }[] };
type Wrapup = { paras?: string[]; highlights?: (string | { text: string })[] };

export async function listGists(site: string, listSlug: string, rows: { id: string; slug: string }[],
  external: { racketId: string; sourcePlatform: string }[]): Promise<Record<string, Gist>> {
  const pages = await creatorPagesAll(site);
  const pts = (reviewPoints as Record<string, Record<string, { points: Point[] }>>)[site] ?? {};
  const rds = (roundups as unknown as Record<string, Record<string, Roundup>>)[site] ?? {};
  const wraps = (wrapups as unknown as Record<string, Record<string, Wrapup>>)[site] ?? {};
  const whys = (rankWhy as Record<string, Record<string, Record<string, string>>>)[site]?.[listSlug] ?? {};
  const out: Record<string, Gist> = {};
  for (const r of rows) {
    const page = pages?.get(r.slug);
    const reviews: ReviewEntry[] = page ? reviewLists(page).counted : [];
    const ids = new Set(reviews.map(x => x.id));
    const rates: (GistRate & { side: string })[] = (pts[r.slug]?.points ?? []).flatMap(p => {
      const rv = p.reviews.filter(x => ids.has(x.review_id)), split = { pos: 0, mix: 0, neg: 0 };
      for (const x of rv) split[x.stance]++;
      const g = reviewerGrade(split);
      return g && rv.length >= COVER_MIN ? [{ label: p.label, word: g.word, k: g.k, side: g.side }] : []; });
    const posts = external.filter(e => e.racketId === r.id && e.sourcePlatform === "Reddit").length;
    const rd = posts >= REDDIT_MIN ? rds[r.slug] ?? null : null;
    const reddit = rd?.paras?.[0] ? { head: rd.headline, text: rd.paras[0], marks: rd.highlights.map(h => h.text).filter(h => rd.paras[0]!.includes(h)) } : null;
    // People like / warn: the Reddit tags where there is a roundup, else the reviewers' graded points.
    const like = rd ? rd.tags.filter(t => t.tone === "pos").map(t => t.text) : rates.filter(x => x.side === "pos").map(x => x.label);
    const warn = rd ? rd.tags.filter(t => t.tone === "neg").map(t => t.text) : rates.filter(x => x.side !== "pos").map(x => `${x.label} is ${x.word.toLowerCase()}`);
    const w = wraps[r.slug], st = w?.paras?.[0] ?? null;
    const short = st ? { text: st, marks: (w?.highlights ?? []).map(h => typeof h === "string" ? h : h.text).filter(h => st.includes(h)) } : null;
    const experts = expertPicks(site, r.slug).slice(0, 3).map(p => ({ outlet: p.l.outlet, pick: p.label?.trim() || `#${p.position} on its list` }));
    // Reviews with a quote first, then the rest.
    const pick = [...reviews].sort((a, b) => Number(!!b.quote) - Number(!!a.quote));
    const cards: GistCard[] = pick.map(x => ({ id: x.id, who: x.creator, kind: x.kind, stance: x.stance, url: x.url,
      thumb: x.kind === "youtube" ? thumbOf(x.url) : x.cover ?? null, video: x.video ?? null, ...(x.noEmbed ? { noEmbed: true } : {}),
      date: x.date, len: x.len, quote: x.quote, plus: x.stood || (x.quote ? null : x.keyPoint || firstSentence(x.short)), minus: x.trade }));
    const g: Gist = { why: whys[r.slug] ?? null, short, like: like.slice(0, 3), warn: warn.slice(0, 3), reddit, experts,
      rates: rates.map(({ label, word, k }) => ({ label, word, k })), cards };
    if (g.why || g.short || g.reddit || g.rates.length || g.cards.length) out[r.id] = g;
  }
  return out;
}
