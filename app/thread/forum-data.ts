// PickleballRecs community (owner mocks 2026-12-01, phase 1): the forum's threads, read from what the paddle pages already
// have (owner OK 2026-12-01: "use the comments and reviews we already have"). Nothing is copied or rewritten: a thread is a
// top-level paddle-page post (its replies are the thread's replies) or a written review, shown in both places. Titles are
// automatic (lib/thread/forum.ts). New forum-only posts (member stories with a type) join in a later step.
import { cache } from "react";
import { and, desc, eq, sql } from "drizzle-orm";
import { reviews } from "../../db/schema";
import { database } from "../../db/data";
import { postTypes, racketComments } from "../../db/comments";
import { liveForumPosts } from "../../db/forum-posts";
import { memberMap } from "../../lib/thread/member-marks";
import { flairFor } from "../../lib/thread/feed";
import { forumTitle, forumSlug, type ForumKind } from "../../lib/thread/forum";
import { withoutYear } from "../../lib/brand-name";
import { niche } from "../../lib/niche";
import { threadRows } from "./data";
/** Written titles for the imported posts (owner 2026-12-01: "give meaningful titles"), keyed by post id; a post without one
 *  keeps its first-sentence title. One in-house Sonnet pass from the posts' own words (no new claims). */
import writtenTitles from "../../db/forum-titles.json";
const TITLES = writtenTitles as Record<string, string>;

export type ForumRacket = { id: string; name: string; href: string; pic: string | null; pct: number | null; pos: number; mix: number; neg: number };
/** stance: a written review's take (its stars), on the posts of a paddle's reviews thread. */
export type ForumReply = { id: string; who: string; level: string | null; at: string; body: string; score: number; parentId: string | null; stance?: "pos" | "mix" | "neg" };
export type ForumThread = { id: string; slug: string; source: "comment" | "reviews" | "story"; /** a paddle's pinned reviews thread */ pinned?: boolean; kind: ForumKind; title: string; body: string; who: string; level: string | null;
  at: string; rackets: string[]; stance: "pos" | "mix" | "neg" | null; replies: ForumReply[]; lastAt: string; lastWho: string; score: number };

const LEVEL = (l: string | null | undefined) => (l && /^[0-9.]+$/.test(l) ? l : null);

export const forumThreads = cache(async (): Promise<{ threads: ForumThread[]; notes: ForumThread[]; rackets: Map<string, ForumRacket> }> => {
  const empty = { threads: [] as ForumThread[], notes: [] as ForumThread[], rackets: new Map<string, ForumRacket>() };
  if (!process.env.DATABASE_URL || niche.id !== "pickleball") return empty;
  try {
    const db = await database(), [{ all }, list, onReviews, posts, onPosts] = await Promise.all([threadRows(), racketComments(db), racketComments(db, 500, "reviews:%"),
      liveForumPosts(db), racketComments(db, 1000, "story:%")]);
    const rackets = new Map<string, ForumRacket>(all.map(r => { const n = r.pos + r.mix + r.neg;
      return [r.id, { id: r.id, name: r.name, href: r.href, pic: r.pic, pct: n ? Math.round(100 * r.pos / n) : null, pos: r.pos, mix: r.mix, neg: r.neg }]; }));
    const tops = list.filter(c => !c.parentId && rackets.has(c.page.slice(7)));
    const types = await postTypes(db, tops.map(c => c.id));
    const members = await memberMap(db, "comment", [...list, ...onReviews, ...onPosts].map(c => c.id));
    const reply = (c: (typeof list)[number]): ForumReply => ({ id: c.id, who: c.alias, level: LEVEL(members.get(c.id)?.level), at: c.at, body: c.body, score: c.score, parentId: c.parentId });
    const kids = new Map<string, ForumReply[]>();
    for (const c of list) if (c.parentId) kids.set(c.parentId, [...(kids.get(c.parentId) ?? []), reply(c)]);
    // A forum post's replies: the comments on its "story:<slug>" page.
    for (const c of onPosts) { const k = c.page; kids.set(k, [...(kids.get(k) ?? []), reply(c)]); }
    // A paddle's reviews thread: replies to it are comments on its "reviews:<racketId>" page.
    for (const c of onReviews) kids.set(c.page, [...(kids.get(c.page) ?? []), reply(c)]);
    const threads: ForumThread[] = tops.map(c => { const f = flairFor(types.get(c.id) ?? null, c.body), kind: ForumKind = f === "question" ? "question" : f === "tip" ? "tip" : "discussion";
      const rs = [...(kids.get(c.id) ?? [])].sort((a, b) => a.at.localeCompare(b.at)), last = rs[rs.length - 1];
      const title = TITLES[c.id] ?? forumTitle(c.body);
      return { id: c.id, slug: forumSlug(title, c.id), source: "comment", kind, title, body: c.body, who: c.alias, level: LEVEL(members.get(c.id)?.level), at: c.at,
        rackets: [c.page.slice(7)], stance: null, replies: rs, lastAt: last?.at ?? c.at, lastWho: last?.who ?? c.alias, score: c.score }; });
    // Owner 2026-12-02: a paddle-page comment is a forum thread only when it is a question or someone replied to it; a one-off
    // remark with no replies stays on its paddle page (as a thread of its own it read as filler).
    // notes: those remarks, shown as plain player notes in the paddle page's community block.
    const notes: ForumThread[] = [];
    for (let i = threads.length - 1; i >= 0; i--) if (threads[i]!.kind !== "question" && threads[i]!.replies.length === 0) notes.push(...threads.splice(i, 1));
    // Paddle reviews (owner 2026-12-01): one pinned thread per paddle that has written reviews; each review is a post in it with
    // its take (from its stars), together with the replies to the thread, oldest first. Reviews are never threads of their own.
    const rows = await db.select({ id: reviews.id, racket_id: reviews.racketId, rating: reviews.rating, review_text: reviews.reviewText, alias: reviews.alias, player_level: reviews.playerLevel,
      created_at: reviews.createdAt }).from(reviews).where(and(eq(reviews.status, "approved"), sql`length(coalesce(${reviews.reviewText}, '')) >= 40`)).orderBy(desc(reviews.createdAt)).limit(2000);
    const byRacket = new Map<string, ForumReply[]>();
    for (const r of rows) { if (!rackets.has(r.racket_id)) continue;
      byRacket.set(r.racket_id, [...(byRacket.get(r.racket_id) ?? []), { id: r.id, who: r.alias ?? "A player", level: LEVEL(r.player_level), at: r.created_at, body: r.review_text ?? "", score: 0,
        parentId: null, stance: r.rating >= 4 ? "pos" : r.rating === 3 ? "mix" : "neg" }]); }
    for (const [rid, rv] of byRacket) { const p = rackets.get(rid)!, posts2 = [...rv, ...(kids.get(`reviews:${rid}`) ?? [])].sort((a, b) => a.at.localeCompare(b.at)), last = posts2[posts2.length - 1]!;
      const slug = `${p.href.split("/").pop()}-player-reviews`;
      threads.push({ id: `reviews-${rid}`, slug, source: "reviews", pinned: true, kind: "review", title: `${withoutYear(p.name)}: player reviews`, body: "", who: "PickleballRecs", level: null,
        at: rv[rv.length - 1]!.at, rackets: [rid], stance: null, replies: posts2, lastAt: last.at, lastWho: last.who, score: 0 }); }
    // New forum posts (member stories with a type, drizzle/0042): the member's own title and words.
    for (const p of posts) { const rs = [...(kids.get(`story:${p.slug}`) ?? [])].sort((a, b) => a.at.localeCompare(b.at)), last = rs[rs.length - 1];
      threads.push({ id: p.id, slug: p.slug, source: "story", kind: p.kind, title: p.title, body: p.body, who: p.who, level: LEVEL(p.level), at: p.at,
        rackets: p.rackets.filter(id => rackets.has(id)), stance: null, replies: rs, lastAt: last?.at ?? p.at, lastWho: last?.who ?? p.who, score: 0 }); }
    threads.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
    notes.sort((a, b) => b.at.localeCompare(a.at));
    return { threads, notes, rackets };
  } catch (error) { console.error("[forum] read failed", error); return empty; }
});

export async function forumThread(slug: string) {
  const { threads, rackets } = await forumThreads();
  const t = threads.find(x => x.slug === slug) ?? threads.find(x => slug.endsWith(`-${x.id.slice(0, 8)}`));
  return t ? { t, rackets, threads } : null;
}
