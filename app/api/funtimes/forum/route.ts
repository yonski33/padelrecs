// Community moderation from the forum pages themselves (owner 2026-12-02: "edit/delete/rename user names (in case of abuse)
// right from the forum pages"). Admin only (checked here on the server), same-origin JSON, the same guard as Edit flair.
// A post is a community story (db/forum-posts.ts) or a comment (a paddle-page post or any reply). Actions:
//  - save: new title (stories), new text, and/or a new name. A member's new name renames their account, so it changes on
//    every post of theirs (db/accounts.ts updateAccount); a guest's changes on this post only.
//  - hide: off the site, kept in the admin queues (status rejected).
//  - delete: gone (a story with its replies; a comment with replies turns into "[removed]" so they stay readable).
//  - block: the member's account is blocked (their posts leave the community lists). Never an admin's account.
// Afterwards every page refreshes on demand (adminJson revalidates the layout). ISR times stay as they are.
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { database } from "../../../../db/data";
import { accountPosts, comments, stories } from "../../../../db/schema";
import { editComment, deleteComment, setCommentStatus } from "../../../../db/comments";
import { setStoryStatus, deleteStory } from "../../../../db/stories";
import { updateAccount, setAccountStatus } from "../../../../db/accounts";
import { ownerDeleted, ownerSetStatus, postStatus } from "../../../../db/trust";
import { adminWriteGuard, adminJson } from "../../../funtimes/auth";
import { getCurrentUser } from "../../../../lib/supabase/auth";
import { allowedAdmin } from "../../../../lib/admin-access";
import { nameProblem } from "../../../../lib/thread/display-name";
import { FORUM_BODY, FORUM_TITLE } from "../../../../lib/thread/forum";
import { forumSite } from "../../../../lib/thread/sites";
import { niche } from "../../../../lib/niche";

const input = z.object({ kind: z.enum(["story", "comment"]), id: z.string().uuid(), action: z.enum(["save", "hide", "delete", "block"]),
  name: z.string().max(100).optional(), title: z.string().max(400).optional(), body: z.string().max(8000).optional() });
const rowsOf = <T>(r: unknown) => (Array.isArray(r) ? r : (r as { rows?: unknown[] }).rows ?? []) as T[];
const NAME_ERR: Record<string, string> = { invalid: "That name isn't allowed. Use 2 to 24 characters, no links.", taken: "Another member already has that name.", missing: "That member is gone." };

export async function POST(request: Request) {
  if (!forumSite(niche.id)) return Response.json({ error: "Not here." }, { status: 404 });
  const forbidden = await adminWriteGuard(request, "application/json"); if (forbidden) return forbidden;
  let v; try { v = input.safeParse(await request.json()); } catch { return adminJson(request, { error: "Invalid request." }, 400); }
  if (!v.success) return adminJson(request, { error: v.error.issues[0]?.message ?? "Invalid request." }, 400);
  const d = v.data, db = await database(), by = (await getCurrentUser())?.id ?? "admin";
  try {
    // Who wrote it: a member's account id, or null for a guest.
    let accountId: string | null = null, guest: string | null = null, story: { title: string; body: string } | null = null, comment: { body: string; alias: string } | null = null;
    if (d.kind === "story") {
      const [s] = rowsOf<{ account_id: string | null; guest_name: string | null; title: string; body: string }>(await db.execute(
        sql`select account_id, guest_name, title, body from ${stories} where id = ${d.id}`));
      if (!s) return adminJson(request, { error: "That post isn't there any more." }, 404);
      accountId = s.account_id; guest = s.guest_name; story = { title: s.title, body: s.body };
    } else {
      const [c] = await db.select({ body: comments.body, alias: comments.alias }).from(comments).where(eq(comments.id, d.id));
      if (!c) return adminJson(request, { error: "That reply isn't there any more." }, 404);
      comment = { body: c.body, alias: c.alias ?? "" };
      accountId = (await db.select({ a: accountPosts.accountId }).from(accountPosts).where(and(eq(accountPosts.kind, "comment"), eq(accountPosts.postId, d.id))))[0]?.a ?? null;
    }

    if (d.action === "block") {
      if (!accountId) return adminJson(request, { error: "This name has no account (a guest). Rename or delete the post instead." }, 400);
      if (allowedAdmin(accountId, process.env.ADMIN_USER_IDS)) return adminJson(request, { error: "That's an admin account." }, 400);
      await setAccountStatus(db, accountId, "blocked");
      console.info("[forum-mod] block", { account: accountId, by });
      return adminJson(request, { result: "blocked" });
    }
    if (d.action === "hide") {
      if (d.kind === "story") await setStoryStatus(db, d.id, "rejected");
      else { const before = await postStatus(db, "comment", d.id); await setCommentStatus(db, d.id, "rejected");
        await ownerSetStatus(db, "comment", d.id, before, "rejected").catch(e => console.error("Trust update failed", e)); }
      console.info("[forum-mod] hide", { kind: d.kind, id: d.id, by });
      return adminJson(request, { result: "hidden" });
    }
    if (d.action === "delete") {
      if (d.kind === "story") await deleteStory(db, d.id);
      else { await ownerDeleted(db, "comment", d.id).catch(e => console.error("Trust update failed", e)); await deleteComment(db, d.id); }
      console.info("[forum-mod] delete", { kind: d.kind, id: d.id, by });
      return adminJson(request, { result: "deleted" });
    }

    // save: text first (checked before anything is written), then the name.
    const name = d.name?.trim(), title = d.title?.trim(), body = d.body?.trim();
    const was = story ? { name: guest ?? "", ...story } : { name: comment!.alias, title: "", body: comment!.body };
    const newTitle = story && title != null && title !== was.title ? title : null, newBody = body != null && body !== was.body ? body : null;
    if (newTitle != null && (newTitle.length < FORUM_TITLE.min || newTitle.length > FORUM_TITLE.max)) return adminJson(request, { error: `A title needs ${FORUM_TITLE.min} to ${FORUM_TITLE.max} characters.` }, 400);
    if (newBody != null && story && newBody.length > FORUM_BODY.max) return adminJson(request, { error: `Keep the post under ${FORUM_BODY.max} characters.` }, 400);
    if (newBody != null && !story && (newBody.length < 2 || newBody.length > 2000)) return adminJson(request, { error: "A reply needs 2 to 2,000 characters." }, 400);
    if (name && !accountId && name !== was.name) { const p = nameProblem(name); if (p) return adminJson(request, { error: p }, 400); }
    if (newTitle != null || newBody != null) {
      if (story) await db.update(stories).set({ ...(newTitle != null ? { title: newTitle } : {}), ...(newBody != null ? { body: newBody } : {}), updatedAt: new Date().toISOString() }).where(eq(stories.id, d.id));
      else { const r = await editComment(db, d.id, { body: newBody }); if (r !== "ok") return adminJson(request, { error: "Saving the text failed." }, 400); }
    }
    let renamed: "account" | "post" | null = null;
    if (name) {
      if (accountId) {
        const r = await updateAccount(db, accountId, { name });
        if (r !== "ok") return adminJson(request, { error: NAME_ERR[r] ?? "Renaming failed." }, 400);
        renamed = "account";
      } else if (name !== was.name) {
        if (story) await db.execute(sql`update ${stories} set guest_name = ${name}, updated_at = ${new Date().toISOString()} where id = ${d.id}`);
        else { const r = await editComment(db, d.id, { alias: name }); if (r !== "ok") return adminJson(request, { error: "Renaming failed." }, 400); }
        renamed = "post";
      }
    }
    console.info("[forum-mod] save", { kind: d.kind, id: d.id, text: newTitle != null || newBody != null, renamed, by });
    return adminJson(request, { result: "saved", renamed, member: !!accountId });
  } catch (error) { console.error("Forum moderation failed", error); return adminJson(request, { error: "Saving failed. Try again." }, 500); }
}
