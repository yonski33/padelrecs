// PickleballRecs community (owner mocks 2026-12-01): the forum's threads. Owner 2026-12-02: paddle-page comments and written
// reviews stay on their paddle page (its normal Discussion section) and are NOT forum threads any more; the forum holds only
// posts made in the community (member stories with a type, drizzle/0042), with their replies (comments on "story:<slug>").
import { cache } from "react";
import { database } from "../../db/data";
import { racketComments } from "../../db/comments";
import { liveForumPosts } from "../../db/forum-posts";
import { memberMap } from "../../lib/thread/member-marks";
import { type ForumKind } from "../../lib/thread/forum";
import { niche } from "../../lib/niche";
import { threadRows } from "./data";

export type ForumRacket = { id: string; name: string; href: string; pic: string | null; pct: number | null; pos: number; mix: number; neg: number };
/** stance: a written review's take (its stars), on the posts of a paddle's reviews thread. */
export type ForumReply = { id: string; who: string; level: string | null; at: string; body: string; score: number; parentId: string | null; stance?: "pos" | "mix" | "neg" };
export type ForumThread = { id: string; slug: string; source: "comment" | "reviews" | "story"; /** a paddle's pinned reviews thread */ pinned?: boolean; kind: ForumKind; title: string; body: string; who: string; level: string | null;
  at: string; rackets: string[]; stance: "pos" | "mix" | "neg" | null; replies: ForumReply[]; lastAt: string; lastWho: string; score: number };

const LEVEL = (l: string | null | undefined) => (l && /^[0-9.]+$/.test(l) ? l : null);

export const forumThreads = cache(async (): Promise<{ threads: ForumThread[]; rackets: Map<string, ForumRacket> }> => {
  const empty = { threads: [] as ForumThread[], rackets: new Map<string, ForumRacket>() };
  if (!process.env.DATABASE_URL || niche.id !== "pickleball") return empty;
  try {
    const db = await database(), [{ all }, posts, onPosts] = await Promise.all([threadRows(), liveForumPosts(db), racketComments(db, 1000, "story:%")]);
    const rackets = new Map<string, ForumRacket>(all.map(r => { const n = r.pos + r.mix + r.neg;
      return [r.id, { id: r.id, name: r.name, href: r.href, pic: r.pic, pct: n ? Math.round(100 * r.pos / n) : null, pos: r.pos, mix: r.mix, neg: r.neg }]; }));
    const members = await memberMap(db, "comment", onPosts.map(c => c.id));
    const kids = new Map<string, ForumReply[]>();
    for (const c of onPosts) kids.set(c.page, [...(kids.get(c.page) ?? []), { id: c.id, who: c.alias, level: LEVEL(members.get(c.id)?.level), at: c.at, body: c.body, score: c.score, parentId: c.parentId }]);
    const threads: ForumThread[] = posts.map(p => { const rs = [...(kids.get(`story:${p.slug}`) ?? [])].sort((a, b) => a.at.localeCompare(b.at)), last = rs[rs.length - 1];
      return { id: p.id, slug: p.slug, source: "story", kind: p.kind, title: p.title, body: p.body, who: p.who, level: LEVEL(p.level), at: p.at,
        rackets: p.rackets.filter(id => rackets.has(id)), stance: null, replies: rs, lastAt: last?.at ?? p.at, lastWho: last?.who ?? p.who, score: 0 }; });
    threads.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
    return { threads, rackets };
  } catch (error) { console.error("[forum] read failed", error); return empty; }
});

export async function forumThread(slug: string) {
  const { threads, rackets } = await forumThreads();
  const t = threads.find(x => x.slug === slug) ?? threads.find(x => slug.endsWith(`-${x.id.slice(0, 8)}`));
  return t ? { t, rackets, threads } : null;
}
