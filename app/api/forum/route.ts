// PickleballRecs community posts (owner 2026-12-01). POST {title, body, kind, rackets[], name} saves a member's or a guest's forum post
// (db/forum-posts.ts): auto-checked, so a clean post goes live at once and a flagged one waits in the admin Stories tab.
// GET ?token=1 hands out a form token. Off on every other site.
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { database, catalog } from "../../../db/data";
import { addForumPost } from "../../../db/forum-posts";
import { postingAs, RESERVED, BLOCKED } from "../../../lib/thread/account-post";
import { NAME_MAX, nameProblem } from "../../../lib/thread/display-name";
import { forumSite } from "../../../lib/thread/sites";
import { FORUM_BODY, FORUM_TITLE, FORUM_PADDLES_MAX, POST_KINDS, type ForumKind } from "../../../lib/thread/forum";
import { issueFormToken, checkFormToken, tokenRejects } from "../../../lib/form-token";
import { createLimiter, clientIp } from "../../../lib/rate-limit";
import { niche } from "../../../lib/niche";
import { network, json, foreign } from "../thread-device";

const off = () => !forumSite(niche.id) || !process.env.DATABASE_URL;
const burst = createLimiter({ limit: 8, windowMs: 60 * 60_000 });
const body = z.object({ title: z.string().trim().min(1).max(FORUM_TITLE.max + 20), body: z.string().trim().max(FORUM_BODY.max + 200).default(""),
  // No flair is fine (owner handoff 2026-12-02): null.
  kind: z.enum(POST_KINDS as [ForumKind, ...ForumKind[]]).nullable().default(null), rackets: z.array(z.string().max(100)).max(FORUM_PADDLES_MAX).default([]),
  formToken: z.string().optional(), website: z.string().optional(), name: z.string().trim().max(NAME_MAX).optional() });

export async function GET(request: Request) {
  if (off()) return json({ error: "Not here." }, 404);
  return new URL(request.url).searchParams.get("token") ? json({ token: issueFormToken() }) : json({});
}

export async function POST(request: Request) {
  if (off()) return json({ error: "Not here." }, 404);
  if (foreign(request)) return json({ error: "Post from the community page, please." }, 403);
  if (!burst.hit(clientIp(request))) return json({ error: "Too many posts. Try again later." }, 429);
  let parsed; try { parsed = body.safeParse(await request.json()); } catch { return json({ error: "Invalid request." }, 400); }
  if (!parsed.success) return json({ error: "Check the title and the post." }, 400);
  const v = parsed.data;
  if (v.website) return json({ status: "pending" }); // honeypot
  if (tokenRejects(checkFormToken(v.formToken))) return json({ error: "The form expired. Reload the page and try again." }, 400);
  try {
    // A signed-in member posts under their reserved name. Guests (owner 2026-12-02: no sign-in for now, to build a base) post
    // under a name, with the same rules as comments: not a member's reserved name, and fewer posts a day (db/forum-posts.ts).
    const db = await database(), poster = await postingAs(db, v.name);
    if (poster.kind === "reserved") return json({ error: RESERVED }, 409);
    if (poster.kind === "blocked") return json({ error: BLOCKED }, 403);
    let guestName: string | null = null;
    if (poster.kind === "guest") { guestName = (v.name ?? "").trim(); const bad = guestName ? nameProblem(guestName) : "Add your name, so players know who they're talking to.";
      if (bad) return json({ error: bad }, 400); }
    // Paddle tags: only listed paddles, by id.
    const listed = new Set((await catalog()).listed.map(r => r.id)), rackets = v.rackets.filter(id => listed.has(id));
    const r = await addForumPost(db, { accountId: poster.kind === "member" ? poster.account.id : null, guestName, title: v.title, body: v.body, rackets, kind: v.kind, network: network(request) });
    if (r.status === "invalid") return json({ error: r.problem }, 400);
    if (r.status === "limited") return json({ error: "That's a lot of posts for one day. Try again tomorrow." }, 429);
    if (r.status === "nocolumn") return json({ error: "Posting opens soon." }, 503);
    if (r.status === "approved") { try { revalidatePath("/", "layout"); } catch { /* outside a request */ } }
    return json({ status: r.status === "approved" ? "live" : r.status, ...(r.status === "approved" ? { slug: r.slug } : {}) });
  } catch (error) { console.error("Forum post failed", error); return json({ error: "Could not post that. Try again?" }, 500); }
}
