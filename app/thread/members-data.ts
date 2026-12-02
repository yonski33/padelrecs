// PickleballRecs member profiles (owner mock "Member profile (live homepage style)", 2026-12-02): one profile per display
// name (lib/thread/forum.ts memberSlug), built from the community feed (forum-data.ts) and, for signed-in members, their
// account (level, side, joined). Real data only: posts, replies, paddles they rated in a written review, paddles they
// play ("Plays it"), questions they answered, first and latest activity.
import { cache } from "react";
import { eq } from "drizzle-orm";
import { accounts } from "../../db/schema";
import { database } from "../../db/data";
import { forumThreads, type ForumThread, type ForumReply } from "./forum-data";
import { memberSlug } from "../../lib/thread/forum";

export type MemberReply = { r: ForumReply; t: ForumThread };
export type Member = { slug: string; name: string; posts: ForumThread[]; replies: MemberReply[]; reviews: ForumThread[]; plays: string[];
  level: string | null; side: string | null; joined: string | null; firstAt: string; lastAt: string; answered: number };

export const forumMembers = cache(async (): Promise<Map<string, Member>> => {
  // Community posts only (owner 2026-12-02: the community starts from zero; forum-data.ts COMMUNITY_START).
  const threads = (await forumThreads()).threads.filter(t => t.community), out = new Map<string, Member>();
  const get = (name: string, at: string) => { const slug = memberSlug(name); let m = out.get(slug);
    if (!m) { m = { slug, name, posts: [], replies: [], reviews: [], plays: [], level: null, side: null, joined: null, firstAt: at, lastAt: at, answered: 0 }; out.set(slug, m); }
    if (at < m.firstAt) m.firstAt = at; if (at >= m.lastAt) { m.lastAt = at; m.name = name; } return m; };
  const answered = new Map<string, Set<string>>();
  for (const t of threads) {
    const m = get(t.who, t.at); m.posts.push(t); if (t.kind === "review") m.reviews.push(t); if (t.level) m.level = m.level ?? t.level;
    if (t.playsIt && t.rackets[0] && !m.plays.includes(t.rackets[0])) m.plays.push(t.rackets[0]);
    for (const r of t.replies) { const x = get(r.who, r.at); x.replies.push({ r, t }); if (r.level) x.level = x.level ?? r.level;
      if (r.playsIt && t.rackets[0] && !x.plays.includes(t.rackets[0])) x.plays.push(t.rackets[0]);
      if (t.kind === "question" && memberSlug(r.who) !== memberSlug(t.who)) answered.set(x.slug, (answered.get(x.slug) ?? new Set()).add(t.id)); }
  }
  for (const [slug, s] of answered) out.get(slug)!.answered = s.size;
  // Signed-in members: their account's level, side and join date (their reserved name is their profile).
  if (process.env.DATABASE_URL) { try { const db = await database();
    for (const a of await db.select({ name: accounts.name, level: accounts.level, side: accounts.side, createdAt: accounts.createdAt }).from(accounts).where(eq(accounts.status, "active"))) {
      const m = out.get(memberSlug(a.name)); if (!m) continue; m.name = a.name; m.joined = a.createdAt; m.level = a.level ?? m.level; m.side = a.side ?? null; }
  } catch (error) { console.error("[members] accounts read failed", error); } }
  for (const m of out.values()) { m.posts.sort((a, b) => b.at.localeCompare(a.at)); m.replies.sort((a, b) => b.r.at.localeCompare(a.r.at)); }
  return out;
});
