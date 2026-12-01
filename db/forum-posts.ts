// PickleballRecs community posts (owner 2026-12-01): a forum post is a member story with a type (drizzle/0042 post_type),
// so the stories table, its admin tab and its comments ("story:<slug>") carry it. Auto-checked (owner 2026-12-01): a clean
// post goes live at once, anything the spam check scores waits in the queue, spam is rejected. The post_type column is read
// and written with SQL and every call tolerates it missing, so this code runs before 0042 is applied.
import { and, count, eq, gte, sql } from "drizzle-orm";
import { accounts, stories } from "./schema";
import { spamScore } from "../lib/review-spam";
import { hasShopLink, storySlug } from "../lib/thread/stories";
import { forumPostProblem, type ForumKind } from "../lib/thread/forum";
import type { getDb } from "./index";
type Database = ReturnType<typeof getDb>;

const PER_DAY = 10;
const noColumn = (e: unknown) => /post_type|solution_id|column .* does not exist/i.test(String((e as { message?: string })?.message ?? e));
const rowsOf = <T>(r: unknown) => (Array.isArray(r) ? r : (r as { rows?: unknown[] }).rows ?? []) as T[];

async function freeSlug(db: Database, base: string) {
  for (let i = 0; i < 50; i++) { const s = i ? `${base}-${i + 1}` : base;
    const [hit] = await db.select({ n: count() }).from(stories).where(eq(stories.slug, s)); if (!Number(hit?.n)) return s; }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

/** Save a member's forum post. Returns invalid (with the problem), limited, nocolumn (0042 not in yet), or the saved status. */
export async function addForumPost(db: Database, p: { accountId: string; title: string; body: string; rackets: string[]; kind: ForumKind; network: string }, now = new Date()) {
  const title = p.title.trim(), body = p.body.trim(), rackets = [...new Set(p.rackets)];
  const problem = forumPostProblem({ title, body, rackets }, hasShopLink); if (problem) return { status: "invalid" as const, problem };
  const [recent] = await db.select({ n: count() }).from(stories).where(and(eq(stories.accountId, p.accountId), gte(stories.createdAt, new Date(now.getTime() - 86_400_000).toISOString())));
  if (Number(recent?.n) >= PER_DAY) return { status: "limited" as const };
  const spam = spamScore({ reviewText: `${title}\n${body}` });
  const status = spam.spam ? "rejected" as const : spam.score === 0 ? "approved" as const : "pending" as const;
  const id = crypto.randomUUID(), at = now.toISOString(), slug = await freeSlug(db, storySlug(title));
  try {
    await db.transaction(async tx => {
      await tx.insert(stories).values({ id, slug, accountId: p.accountId, title, body, rackets, status, spamScore: spam.score, network: p.network, createdAt: at, updatedAt: at });
      await tx.execute(sql`update ${stories} set "post_type" = ${p.kind} where ${stories.id} = ${id}`);
    });
  } catch (error) { if (noColumn(error)) return { status: "nocolumn" as const }; throw error; }
  return { status, id, slug };
}

export type ForumStory = { id: string; slug: string; title: string; body: string; kind: ForumKind; rackets: string[]; who: string; level: string | null; at: string };
/** Live forum posts (stories with a type), newest first; empty before 0042. */
export async function liveForumPosts(db: Database, limit = 500): Promise<ForumStory[]> {
  try {
    const res = await db.execute(sql`select s.id, s.slug, s.title, s.body, s."post_type" as kind, s.rackets, a.name as who, a.level, s.created_at as at
      from ${stories} s join ${accounts} a on a.id = s.account_id where s.status = 'approved' and a.status = 'active' and s."post_type" is not null
      order by s.created_at desc limit ${limit}`);
    return rowsOf<ForumStory>(res).map(r => ({ ...r, rackets: Array.isArray(r.rackets) ? r.rackets : [] }));
  } catch (error) { if (!noColumn(error)) console.error("[forum] posts read failed", error); return []; }
}
