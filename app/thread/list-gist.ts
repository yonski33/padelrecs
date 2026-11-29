// The +/− gist on PickleballRecs ranking rows (owner OK 2026-11-29, from the owner's ZipRecs idea): a short taste of the
// product page, never a copy of it. Server only, from data the site already has, no new writing:
//  - the short-version headline (db/creators/reviewer-wrapups.json),
//  - up to two "loved for" and two "watch for" points with their grade word (db/creators/review-points.json, agree-grade.ts),
//  - the Reddit take in words only, from the paddle's stored Reddit posts (5+ posts, no counts),
//  - two or three review cards (reviewer, take, one line, thumbnail),
// and a link to the full page. Empty parts are left out; a paddle with nothing to show gets no gist at all.
import { reviewerGrade, COVER_MIN } from "../../lib/thread/agree-grade";
import { creatorPagesAll } from "../../lib/thread/creator-data";
import { reviewLists, type ReviewEntry } from "../../lib/thread/creators";
import { thumbOf } from "../../lib/thread/web-sources";
import wrapups from "../../db/creators/reviewer-wrapups.json";
import reviewPoints from "../../db/creators/review-points.json";

export type GistPoint = { label: string; word: string; k: string };
export type GistCard = { id: string; who: string; kind: "youtube" | "blog" | "tiktok"; stance: "pos" | "mix" | "neg"; line: string; url: string; thumb: string | null; video: string | null; noEmbed?: boolean };
export type Gist = { head: string | null; likes: GistPoint[]; warns: GistPoint[]; reddit: string | null; cards: GistCard[] };

/** Reddit posts needed before the gist says anything about Reddit (the product page's REDDIT_MIN_POSTS). */
const REDDIT_MIN = 5;
const CARDS = 3;
const toneWord = (pos: number, neg: number, all: number) => pos * 2 > all ? "Mostly positive" : neg * 2 > all ? "Mostly negative" : "Mixed";
const firstSentence = (t: string) => t.split(/(?<=[.!?])\s+(?=[A-Z])/)[0] ?? t;

export async function listGists(site: string, rows: { id: string; slug: string }[],
  external: { racketId: string; sourcePlatform: string; sentiment: "positive" | "negative" | "mixed" | null }[]): Promise<Record<string, Gist>> {
  const pages = await creatorPagesAll(site);
  const wraps = (wrapups as Record<string, Record<string, { headline?: string }>>)[site] ?? {};
  const pts = (reviewPoints as Record<string, Record<string, { points: { label: string; reviews: { stance: "pos" | "mix" | "neg" }[] }[] }>>)[site] ?? {};
  const out: Record<string, Gist> = {};
  for (const r of rows) {
    const graded = (pts[r.slug]?.points ?? []).flatMap(p => {
      const split = { pos: 0, mix: 0, neg: 0 }; for (const x of p.reviews) split[x.stance]++;
      const g = reviewerGrade(split); return g && p.reviews.length >= COVER_MIN ? [{ label: p.label, word: g.word, k: g.k, n: p.reviews.length }] : []; });
    const likes = graded.filter(g => g.word === "Great" || g.word === "Good").sort((a, b) => a.k.localeCompare(b.k) || b.n - a.n).slice(0, 2);
    const warns = graded.filter(g => g.word === "Weak" || g.word === "Mixed").sort((a, b) => b.k.localeCompare(a.k) || b.n - a.n).slice(0, 2);
    const rd = external.filter(e => e.racketId === r.id && e.sourcePlatform === "Reddit");
    const reddit = rd.length >= REDDIT_MIN ? toneWord(rd.filter(e => e.sentiment === "positive").length, rd.filter(e => e.sentiment === "negative").length, rd.length) : null;
    const page = pages?.get(r.slug);
    const reviews: ReviewEntry[] = page ? reviewLists(page).counted : [];
    // Videos with a one-line key point first, then the rest; never two from the same channel.
    const pick = [...reviews].sort((a, b) => Number(!!b.keyPoint) - Number(!!a.keyPoint) || Number(b.kind === "youtube") - Number(a.kind === "youtube"));
    const seen = new Set<string>(), cards: GistCard[] = [];
    for (const x of pick) { if (cards.length >= CARDS || seen.has(x.creator)) continue; seen.add(x.creator);
      cards.push({ id: x.id, who: x.creator, kind: x.kind, stance: x.stance, line: x.keyPoint || firstSentence(x.short), url: x.url,
        thumb: x.kind === "youtube" ? thumbOf(x.url) : x.cover ?? null, video: x.video ?? null, ...(x.noEmbed ? { noEmbed: true } : {}) }); }
    const head = wraps[r.slug]?.headline ?? null;
    const g: Gist = { head, likes: likes.map(({ label, word, k }) => ({ label, word, k })), warns: warns.map(({ label, word, k }) => ({ label, word, k })), reddit, cards };
    if (g.head || g.likes.length || g.warns.length || g.reddit || g.cards.length) out[r.id] = g;
  }
  return out;
}
