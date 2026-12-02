// /account (PadelRecs Thread): optional player accounts. Sign in with an email link (no passwords), reserve a name, set level
// and side, sign out, delete the account. Private: never cached or indexed (proxy.ts PRIVATE), so public pages stay cached
// and only this page and /api/account know who is signed in.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "../thread/shell";
import { AccountPanel } from "../thread/live/account";
import { accountSite, forumSite } from "../../lib/thread/sites";
import { CommunitySignIn } from "../thread/live/community-signin";
import { Fonts } from "../thread/live/community-ui";
import "../thread/community-v2.css";
import { niche } from "../../lib/niche";
import { database } from "../../db/data";
import { currentPlayer, safeNext } from "../../lib/thread/account-session";
import { profileValues } from "../../lib/review-options";
import { googleSignIn, googleClientId } from "../../lib/thread/google-signin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!accountSite(niche.id)) notFound();
  const q = await searchParams;
  let me: Awaited<ReturnType<typeof currentPlayer>> = null;
  try { if (process.env.DATABASE_URL) me = await currentPlayer(await database()); } catch (error) { console.error("Account page read failed", error); }
  const initial = me ? { signedIn: true as const, email: me.user.email, account: me.account && { name: me.account.name, level: me.account.level, side: me.account.side, status: me.account.status } } : { signedIn: false as const };
  // The community site's signed-out page in the refreshed look (owner handoff 2026-12-02).
  if (!me && forumSite(niche.id)) return <Shell active="community" cta={{ label: "+ New post", href: "/discussions/new" }}>
    <CommunitySignIn next={q.next ? safeNext(q.next) : null} failed={q.signin === "failed"} google={await googleSignIn()} googleId={await googleClientId()}/></Shell>;
  const panel = <AccountPanel initial={initial} next={q.next ? safeNext(q.next) : null} failed={q.signin === "failed"}
    levels={profileValues("playerLevel")} sides={profileValues("playingSide")} google={!me && await googleSignIn()} googleId={me ? null : await googleClientId()}/>;
  // Signed in on the community site: the same panel in the refreshed look (community-v2.css maps its th-* classes).
  if (forumSite(niche.id)) return <Shell active="community" cta={{ label: "+ New post", href: "/discussions/new" }}><div className="cv"><Fonts/><div className="acct">
    {/* Owner 2026-12-02: a clear way back to the community from the account page. */}
    <nav className="acct-top" aria-label="Community"><a className="pill" href={q.next ? safeNext(q.next) : "/discussions"}>{q.next && safeNext(q.next) !== "/discussions" ? "← Back to where you were" : "← Back to discussions"}</a>
      <a className="pill pri" href="/discussions/new">＋ Start a post</a></nav>{panel}</div></div></Shell>;
  return <Shell>
    <main className="th-main">
      <div className="th-col" style={{ maxWidth: 620 }}>
        {panel}
      </div>
    </main>
  </Shell>;
}
