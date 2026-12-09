// PickleballRecs community in the live design (owner mocks 2026-12-02, mocks-live/): one feed of posts, each tagged with the
// paddle it is about. A post is (owner 2026-12-02: "tag and show them") either
//  - a top-level comment on a paddle page ("racket:<id>", tagged with that paddle) or on the community itself ("forum:general",
//    no paddle), its type from post_type (drizzle/0035, 0043) or guessed from its words, its replies the comment's replies;
//  - a written player review (the reviews table, 40+ characters), a Player review post with the reviewer's take, its replies
//    the comments on "review:<reviewId>";
//  - a member story saved as a forum post (drizzle/0042), its replies on "story:<slug>".
// Nothing is copied: the paddle page and the community show the same rows. "Plays it" (drizzle/0043) marks a poster who plays
// the paddle; a written review always does. Titles of the older paddle-page posts and reviews: db/forum-titles.json (one
// in-house pass from their own words), else the post's first sentence.
import { cache } from "react";
import { and, desc, eq, sql } from "drizzle-orm";
import { reviews } from "../../db/schema";
import { database } from "../../db/data";
import { playsIt, postTypes, racketComments, type SiteComment } from "../../db/comments";
import { liveForumPosts } from "../../db/forum-posts";
import { memberMap } from "../../lib/thread/member-marks";
import { postFlair } from "../../lib/thread/feed";
import { forumTitle, forumSlug, type ForumKind } from "../../lib/thread/forum";
import { niche } from "../../lib/niche";
import { forumSite } from "../../lib/thread/sites";
import { threadRows } from "./data";
import writtenTitles from "../../db/forum-titles.json";
const TITLES = writtenTitles as Record<string, string>;

/** When the community went live (#835 merged, 2026-12-01; SkinRecs from 2026-12-03). Owner 2026-12-02: the community starts from zero. Older paddle-page
 *  comments and written reviews stay on their paddle pages (and their own thread pages, noindex) but are not community posts:
 *  they are left out of the hub, the sitemap, member profiles and the community's lists. */
export const COMMUNITY_START = ({ padel: "2026-12-05T12:00:00Z", skin: "2026-12-03T12:00:00Z", discgolf: "2026-12-03T12:00:00Z", audio: "2026-12-03T12:00:00Z", running: "2026-12-03T12:00:00Z", keyboard: "2026-12-03T12:00:00Z", monitor: "2026-12-03T12:00:00Z", coffee: "2026-12-04T00:00:00Z", camera: "2026-12-04T00:00:00Z", climbing: "2026-12-09T00:00:00Z", simracing: "2026-12-03T12:00:00Z", tennis: "2026-12-03T12:00:00Z", laptop: "2026-12-09T12:00:00Z", sleep: "2026-12-09T00:00:00Z", fragrance: "2026-12-10T00:00:00Z" } as Record<string, string>)[niche.id] ?? "2026-12-01T20:39:29Z";

export type ForumRacket = { id: string; name: string; brand: string | null; href: string; pic: string | null; pct: number | null; pos: number; mix: number; neg: number };
export type ForumReply = { id: string; who: string; level: string | null; at: string; body: string; score: number; parentId: string | null; playsIt: boolean };
export type ForumThread = { id: string; slug: string; source: "comment" | "review" | "story"; /** a real community post (COMMUNITY_START) */ community: boolean; kind: ForumKind; /** the flair shown on the post: null when none was picked (owner handoff 2026-12-02) */ flair: ForumKind | null; title: string; body: string; who: string;
  level: string | null; at: string; rackets: string[]; /** a written review's take */ stance: "pos" | "mix" | "neg" | null; playsIt: boolean;
  /** where replies to this post are saved, and under which parent */ page: string; parentId: string | null;
  replies: ForumReply[]; lastAt: string; lastWho: string; score: number };

/** The level shown next to a name: a rating on PickleballRecs ("3.5"); a skin type on SkinRecs (its profile's options). */
const LEVELS = new Set((niche.profile.playerLevel?.options ?? []).map(o => o.value));
const LEVEL = (l: string | null | undefined) => (l && (niche.id === "pickleball" ? /^[0-9.]+$/.test(l) : LEVELS.has(l)) ? l : null);
const TYPED: Record<string, ForumKind> = { question: "question", tip: "tip", review: "review", bag: "bag", deal: "deal", discussion: "discussion" };

export const forumThreads = cache(async (): Promise<{ threads: ForumThread[]; rackets: Map<string, ForumRacket> }> => {
  const empty = { threads: [] as ForumThread[], rackets: new Map<string, ForumRacket>() };
  if (!process.env.DATABASE_URL || !forumSite(niche.id)) return empty;
  try {
    const db = await database();
    const [{ all }, onRackets, onForum, onReviews, posts, onPosts] = await Promise.all([threadRows(), racketComments(db), racketComments(db, 2000, "forum:%"),
      racketComments(db, 2000, "review:%"), liveForumPosts(db), racketComments(db, 1000, "story:%")]);
    const rackets = new Map<string, ForumRacket>(all.map(r => { const n = r.pos + r.mix + r.neg;
      return [r.id, { id: r.id, name: r.name, brand: r.brand ?? null, href: r.href, pic: r.pic, pct: n ? Math.round(100 * r.pos / n) : null, pos: r.pos, mix: r.mix, neg: r.neg }]; }));
    const every = [...onRackets, ...onForum, ...onReviews, ...onPosts];
    const [members, types, owns] = await Promise.all([memberMap(db, "comment", every.map(c => c.id)), postTypes(db, every.filter(c => !c.parentId).map(c => c.id)), playsIt(db, every.map(c => c.id))]);
    const reply = (c: SiteComment): ForumReply => ({ id: c.id, who: c.alias, level: LEVEL(members.get(c.id)?.level), at: c.at, body: c.body, score: c.score, parentId: c.parentId, playsIt: owns.has(c.id) });
    const oldest = (xs: ForumReply[]) => xs.sort((a, b) => a.at.localeCompare(b.at));
    // Replies: a comment's children; a review's or a story's are the comments on its own page (one level, as on paddle pages).
    const kids = new Map<string, ForumReply[]>();
    for (const c of [...onRackets, ...onForum]) if (c.parentId) kids.set(c.parentId, [...(kids.get(c.parentId) ?? []), reply(c)]);
    for (const c of [...onReviews, ...onPosts]) kids.set(c.page, [...(kids.get(c.page) ?? []), reply(c)]);
    const threads: ForumThread[] = [];
    // Paddle-page and community comments.
    for (const c of [...onRackets, ...onForum]) {
      if (c.parentId) continue;
      const rid = c.page.startsWith("racket:") ? c.page.slice(7) : null;
      if (rid && !rackets.has(rid)) continue;
      const t = types.get(c.id), kind: ForumKind = t && t !== "none" ? TYPED[t] ?? "discussion" : t === "none" ? "discussion" : postFlair(c.body) ?? "discussion";
      const rs = oldest([...(kids.get(c.id) ?? [])]), last = rs[rs.length - 1], title = TITLES[c.id] ?? forumTitle(c.body);
      threads.push({ id: c.id, slug: forumSlug(title, c.id), source: "comment", community: !rid || Date.parse(c.at) >= Date.parse(COMMUNITY_START), kind, flair: t === "none" ? null : kind, title, body: c.body, who: c.alias, level: LEVEL(members.get(c.id)?.level), at: c.at,
        rackets: rid ? [rid] : [], stance: null, playsIt: owns.has(c.id), page: c.page, parentId: c.id, replies: rs, lastAt: last?.at ?? c.at, lastWho: last?.who ?? c.alias, score: c.score });
    }
    // Written player reviews.
    const rows = await db.select({ id: reviews.id, racket_id: reviews.racketId, rating: reviews.rating, review_text: reviews.reviewText, alias: reviews.alias, player_level: reviews.playerLevel,
      created_at: reviews.createdAt }).from(reviews).where(and(eq(reviews.status, "approved"), sql`length(coalesce(${reviews.reviewText}, '')) >= 40`)).orderBy(desc(reviews.createdAt)).limit(2000);
    for (const r of rows) { if (!rackets.has(r.racket_id)) continue;
      const body = (r.review_text ?? "").trim(), title = TITLES[r.id] ?? forumTitle(body), rs = oldest([...(kids.get(`review:${r.id}`) ?? [])]), last = rs[rs.length - 1];
      threads.push({ id: r.id, slug: forumSlug(title, r.id), source: "review", community: false, kind: "review", flair: "review", title, body, who: r.alias ?? "A player", level: LEVEL(r.player_level), at: r.created_at,
        rackets: [r.racket_id], stance: r.rating >= 4 ? "pos" : r.rating === 3 ? "mix" : "neg", playsIt: true, page: `review:${r.id}`, parentId: null,
        replies: rs, lastAt: last?.at ?? r.created_at, lastWho: last?.who ?? r.alias ?? "A player", score: 0 }); }
    // Member stories saved as forum posts (drizzle/0042).
    for (const p of posts) { const rs = oldest([...(kids.get(`story:${p.slug}`) ?? [])]), last = rs[rs.length - 1];
      threads.push({ id: p.id, slug: p.slug, source: "story", community: true, kind: p.kind ?? "discussion", flair: p.kind, title: p.title, body: p.body, who: p.who, level: LEVEL(p.level), at: p.at,
        rackets: p.rackets.filter(id => rackets.has(id)), stance: null, playsIt: false, page: `story:${p.slug}`, parentId: null, replies: rs, lastAt: last?.at ?? p.at, lastWho: last?.who ?? p.who, score: 0 }); }
    // Newest post first (the mock's Latest: by when it was posted).
    threads.sort((a, b) => b.at.localeCompare(a.at));
    return { threads, rackets };
  } catch (error) { console.error("[forum] read failed", error); return empty; }
});

export async function forumThread(slug: string) {
  const { threads, rackets } = await forumThreads();
  const t = threads.find(x => x.slug === slug) ?? threads.find(x => slug.endsWith(`-${x.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toLowerCase()}`));
  return t ? { t, rackets, threads } : null;
}
