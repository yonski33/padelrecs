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
/** A post without a flair (owner handoff 2026-12-02) has no post_type, so from this date every pickleball story counts as a
 *  forum post (member stories are a PadelRecs pilot, so pickleball has none of its own). */
const FLAIRLESS_SINCE = "2026-12-02T00:00:00Z";
/** Guests (owner 2026-12-02, no sign-in for now): fewer posts a day, counted per network. */
const GUEST_PER_DAY = 3;
const noColumn = (e: unknown) => /post_type|solution_id|guest_name|column .* does not exist/i.test(String((e as { message?: string })?.message ?? e));
const rowsOf = <T>(r: unknown) => (Array.isArray(r) ? r : (r as { rows?: unknown[] }).rows ?? []) as T[];

async function freeSlug(db: Database, base: string) {
  for (let i = 0; i < 50; i++) { const s = i ? `${base}-${i + 1}` : base;
    const [hit] = await db.select({ n: count() }).from(stories).where(eq(stories.slug, s)); if (!Number(hit?.n)) return s; }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

/** Save a forum post by a member (accountId) or a guest (guestName, drizzle/0045). Returns invalid (with the problem), limited,
 *  nocolumn (0042 / 0045 not in yet), or the saved status. */
export async function addForumPost(db: Database, p: { accountId: string | null; guestName?: string | null; title: string; body: string; rackets: string[]; kind: ForumKind | null; network: string }, now = new Date()) {
  const title = p.title.trim(), body = p.body.trim(), rackets = [...new Set(p.rackets)], guest = p.accountId ? null : (p.guestName ?? "").trim();
  if (guest === "") return { status: "invalid" as const, problem: "Add your name." };
  const problem = forumPostProblem({ title, body, rackets }, hasShopLink); if (problem) return { status: "invalid" as const, problem };
  const since = new Date(now.getTime() - 86_400_000).toISOString();
  const [recent] = await db.select({ n: count() }).from(stories)
    .where(and(p.accountId ? eq(stories.accountId, p.accountId) : eq(stories.network, p.network), gte(stories.createdAt, since)));
  if (Number(recent?.n) >= (p.accountId ? PER_DAY : GUEST_PER_DAY)) return { status: "limited" as const };
  const spam = spamScore({ reviewText: `${title}\n${body}` });
  const status = spam.spam ? "rejected" as const : spam.score === 0 ? "approved" as const : "pending" as const;
  const id = crypto.randomUUID(), at = now.toISOString(), slug = await freeSlug(db, storySlug(title));
  try {
    await db.transaction(async tx => {
      if (p.accountId) await tx.insert(stories).values({ id, slug, accountId: p.accountId, title, body, rackets, status, spamScore: spam.score, network: p.network, createdAt: at, updatedAt: at });
      else await tx.execute(sql`insert into ${stories} (id, slug, account_id, guest_name, title, body, rackets, status, spam_score, network, created_at, updated_at)
        values (${id}, ${slug}, null, ${guest}, ${title}, ${body}, ${JSON.stringify(rackets)}::jsonb, ${status}, ${spam.score}, ${p.network}, ${at}, ${at})`);
      if (p.kind) await tx.execute(sql`update ${stories} set "post_type" = ${p.kind} where ${stories.id} = ${id}`);
    });
  } catch (error) { if (noColumn(error) || /account_id.*not-null|null value in column "account_id"/i.test(String(error))) return { status: "nocolumn" as const }; throw error; }
  return { status, id, slug };
}

export type ForumStory = { id: string; slug: string; title: string; body: string; kind: ForumKind | null; rackets: string[]; who: string; level: string | null; at: string };
/** Live forum posts (stories with a type), newest first: members' and guests' (0045); members only before 0045, empty before 0042. */
export async function liveForumPosts(db: Database, limit = 500): Promise<ForumStory[]> {
  const read = async (guests: boolean) => rowsOf<ForumStory>(await db.execute(guests
    ? sql`select s.id, s.slug, s.title, s.body, s."post_type" as kind, s.rackets, coalesce(a.name, s.guest_name) as who, a.level, s.created_at as at
      from ${stories} s left join ${accounts} a on a.id = s.account_id where s.status = 'approved' and (s."post_type" is not null or s.created_at >= ${FLAIRLESS_SINCE})
      and ((s.account_id is not null and a.status = 'active') or (s.account_id is null and s.guest_name is not null)) order by s.created_at desc limit ${limit}`
    : sql`select s.id, s.slug, s.title, s.body, s."post_type" as kind, s.rackets, a.name as who, a.level, s.created_at as at
      from ${stories} s join ${accounts} a on a.id = s.account_id where s.status = 'approved' and a.status = 'active' and (s."post_type" is not null or s.created_at >= ${FLAIRLESS_SINCE})
      order by s.created_at desc limit ${limit}`)).map(r => ({ ...r, rackets: Array.isArray(r.rackets) ? r.rackets : [] }));
  try { return await read(true); } catch (error) {
    if (!noColumn(error)) { console.error("[forum] posts read failed", error); return []; }
    try { return await read(false); } catch (e) { if (!noColumn(e)) console.error("[forum] posts read failed", e); return []; } }
}

/** Guest posts for the admin Stories tab (drizzle/0045): the tab's member query joins accounts, so these come separately. */
export async function adminGuestPosts(db: Database, status: "pending" | "approved" | "rejected" | "all", limit = 50) {
  try {
    const res = await db.execute(sql`select id, slug, title, body, rackets, status, created_at as at, updated_at as "updatedAt", edited_at as "editedAt", guest_name as name,
      spam_score as "spamScore" from ${stories} where account_id is null and guest_name is not null ${status === "all" ? sql`` : sql`and status = ${status}`}
      order by created_at desc limit ${limit}`);
    return rowsOf<{ id: string; slug: string; title: string; body: string; rackets: string[]; status: "pending" | "approved" | "rejected"; at: string; updatedAt: string;
      editedAt: string | null; name: string; spamScore: number }>(res);
  } catch (error) { if (!noColumn(error)) console.error("[forum] guest posts read failed", error); return []; }
}
