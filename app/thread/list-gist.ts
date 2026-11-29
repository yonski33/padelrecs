// The +/− quick look on PickleballRecs ranking rows, v2 (owner OK 2026-11-29, the ZipRecs idea: "the full gist plus all the
// reviews, in the list"). Server only, from data the site already has. The row's own TL;DR stays the summary, so no headline here.
//  - why: one line on why the paddle sits where it does on THIS list (db/creators/rank-why.json, written per list and paddle,
//    checked by scripts/rank-why-check.mts); left out where none is stored,
//  - How it plays: the product page's graded point rows, each with its written sentence and marker, the same agree-grade rules
//    (COVER_MIN covering reviews), and the players' 3-part split per point only from PLAYERS_MIN votes,
//  - What Reddit says: the written Reddit roundup paragraphs (db/creators/reddit-roundups.json), only from 5+ stored posts, no counts,
//  - every counted review card (reviewer, Loved it / Mixed / Not for me, one line).
// Empty parts are left out; a paddle with nothing to show gets no gist at all.
import { reviewerGrade, playersLean, pickLine, OVERLAP_WORDS, COVER_MIN, type Lean } from "../../lib/thread/agree-grade";
import { creatorPagesAll } from "../../lib/thread/creator-data";
import { reviewLists, type ReviewEntry } from "../../lib/thread/creators";
import { thumbOf } from "../../lib/thread/web-sources";
import { traitGroupsFor } from "../../lib/thread/traits";
import { traitCounts, traitGroup } from "./data";
import reviewPoints from "../../db/creators/review-points.json";
import roundups from "../../db/creators/reddit-roundups.json";
import rankWhy from "../../db/creators/rank-why.json";

export type GistPlay = { key: string; label: string; word: string; k: string; sentence: string; mark: string | null; lean: Lean | null };
export type GistCard = { id: string; who: string; kind: "youtube" | "blog" | "tiktok"; stance: "pos" | "mix" | "neg"; line: string; url: string;
  thumb: string | null; video: string | null; noEmbed?: boolean };
export type Gist = { why: string | null; plays: GistPlay[]; reddit: string[]; cards: GistCard[] };

/** Reddit posts needed before the gist says anything about Reddit (the product page's REDDIT_MIN_POSTS). */
const REDDIT_MIN = 5;
/** The vote box behind each point and its "rates it well" option (creator-page.tsx PB_POINT_VOTES; Resets and dinks has none). */
const POINT_VOTES: Record<string, { key: string; good: string }> = { spin: { key: "spin", good: "lots" }, sweet: { key: "sweet_spot", good: "big" },
  comfort: { key: "arm", good: "very" }, power: { key: "pop", good: "high" } };
const firstSentence = (t: string) => t.split(/(?<=[.!?])\s+(?=[A-Z])/)[0] ?? t;
type Point = { key: string; label: string; line: string; sentence?: string; mark?: string; reviews: { review_id: string; stance: "pos" | "mix" | "neg"; evidence: string }[] };

export async function listGists(site: string, listSlug: string, rows: { id: string; slug: string }[],
  external: { racketId: string; sourcePlatform: string }[]): Promise<Record<string, Gist>> {
  const [pages, tc] = await Promise.all([creatorPagesAll(site), traitCounts().catch(() => null)]);
  const pts = (reviewPoints as Record<string, Record<string, { points: Point[] }>>)[site] ?? {};
  const rds = (roundups as Record<string, Record<string, { paras?: string[] }>>)[site] ?? {};
  const whys = (rankWhy as Record<string, Record<string, Record<string, string>>>)[site]?.[listSlug] ?? {};
  const vgs = traitGroupsFor(site), words = OVERLAP_WORDS[site] ?? {};
  const out: Record<string, Gist> = {};
  for (const r of rows) {
    const page = pages?.get(r.slug);
    const reviews: ReviewEntry[] = page ? reviewLists(page).counted : [];
    const ids = new Set(reviews.map(x => x.id));
    const points = (pts[r.slug]?.points ?? []).map(p => ({ ...p, reviews: p.reviews.filter(x => ids.has(x.review_id)) }));
    const plays: GistPlay[] = points.flatMap(p => {
      const split = { pos: 0, mix: 0, neg: 0 }; for (const x of p.reviews) split[x.stance]++;
      const g = reviewerGrade(split);
      if (!g || p.reviews.length < COVER_MIN) return [];
      const others = points.filter(x => x.key !== p.key).map(x => words[x.key]).filter((x): x is RegExp => !!x);
      const sentence = p.sentence ?? pickLine(p.line, p.reviews.filter(x => g.side === "mix" || x.stance === g.side).map(x => x.evidence), others);
      const pv = POINT_VOTES[p.key], vg = pv ? vgs.find(v => v.key === pv.key) : undefined;
      const lean = pv && vg && tc ? playersLean(traitGroup(tc, r.id, pv.key), vg.options, pv.good) : null;
      return [{ key: p.key, label: p.label, word: g.word, k: g.k, sentence, mark: p.sentence && p.mark ? p.mark : null, lean }]; });
    const posts = external.filter(e => e.racketId === r.id && e.sourcePlatform === "Reddit").length;
    const reddit = posts >= REDDIT_MIN ? (rds[r.slug]?.paras ?? []).filter(Boolean) : [];
    // Reviews with a one-line key point first, then the rest.
    const pick = [...reviews].sort((a, b) => Number(!!b.keyPoint) - Number(!!a.keyPoint));
    const cards: GistCard[] = pick.map(x => ({ id: x.id, who: x.creator, kind: x.kind, stance: x.stance, line: x.keyPoint || firstSentence(x.short), url: x.url,
      thumb: x.kind === "youtube" ? thumbOf(x.url) : x.cover ?? null, video: x.video ?? null, ...(x.noEmbed ? { noEmbed: true } : {}) }));
    const g: Gist = { why: whys[r.slug] ?? null, plays, reddit, cards };
    if (g.why || g.plays.length || g.reddit.length || g.cards.length) out[r.id] = g;
  }
  return out;
}
