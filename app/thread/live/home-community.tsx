"use client";
// The PickleballRecs home's "From the community" (owner 2026-12-03), under Top paddles right now: the community feed's rows
// (the newest posts, flair filters) in the community look, with no composer on top, only "+ New post" (to /discussions/new), and
// "See all discussions" under the posts. The rows are the /discussions feed's own (app/thread/hub-posts.ts).
import { useState } from "react";
import { memberHref, type ForumKind } from "../../../lib/thread/forum";
import { CW } from "../../../lib/thread/community-words";
import { Av, Flair, FLAIR, FLAIR_PICK, Fonts, plural } from "./community-ui";
import type { HubPost } from "./community-hub";

const SHOW = 4;

/** `v3`: the v3 homes (DiscGolfRecs, owner 2026-12-03): the section in that home's own card and heading (th-card, th-h2). */
/** The v4 home's post type colours (owner mock "PickleballRecs Home v4", 2026-12-05). */
const TYPE_TONE: Partial<Record<ForumKind, string>> = { tip: "#a07a12", review: "#2e6b4f", question: "#3d5a8a", bag: "#6a4f8a" };

/** `v3`: the v3 homes (DiscGolfRecs, owner 2026-12-03): the section in that home's own card and heading (th-card, th-h2).
 *  `v4`: the v4 home (PickleballRecs, owner mock 2026-12-05): the flair chips beside the heading, no "+ New post" (the
 *  header has it), the flair as coloured text after the time, two-line excerpts. */
export function HomeCommunity({ posts, v3 = false, v4 = false }: { posts: HubPost[]; v3?: boolean; v4?: boolean }) {
  const [fl, setFl] = useState<ForumKind | "">("");
  const shown = posts.filter(p => !fl || p.flair === fl).slice(0, SHOW);
  // Only the flairs that have posts, in the composer's order.
  const kinds = FLAIR_PICK.filter(k => posts.some(p => p.flair === k));
  if (v4) return <section className="tch-card tch-sec v4h-cm">
    <div className="v4h-cm-h"><h2>From the community</h2>
      {kinds.length > 0 && <div className="v4h-cm-f" role="group" aria-label="Filter by flair">
        <button type="button" aria-pressed={!fl} onClick={() => setFl("")}>All</button>
        {kinds.map(k => <button key={k} type="button" aria-pressed={fl === k} onClick={() => setFl(fl === k ? "" : k)}>{FLAIR[k]}</button>)}</div>}</div>
    {shown.length ? shown.map(p => { const href = `/discussions/${p.slug}`;
      return <article key={p.slug} className="v4h-post">
        <div className="m"><span className="av" aria-hidden="true">{p.who.slice(0, 2).toUpperCase()}</span><a className="nm" href={memberHref(p.who)}>{p.who}</a><span>{p.ago}</span>
          {p.flair && <span className="fl" style={{ color: TYPE_TONE[p.flair] ?? "#4a514c" }}>{`· ${FLAIR[p.flair]}`}</span>}</div>
        <h3><a href={href}>{p.title}</a></h3>
        {p.excerpt && <p>{p.excerpt}</p>}
        <a className="r" href={`${href}#replies`}>{p.replies ? plural(p.replies, "reply", "replies") : "Reply"}</a>
      </article>; })
      : <div className="v4h-cm-none">{posts.length ? "No posts here yet." : "No posts yet. Be the first."}</div>}
    <div className="v4h-cm-more"><a href="/discussions">See all discussions</a></div>
  </section>;
  // The heading in the home's own style (tch-sec-h); the rest in the community look (.cv).
  return <section className={v3 ? "th-card th-sec tch-cm th-hcm" : "tch-card tch-sec tch-cm"}><Fonts/>
    <div className={v3 ? "th-head-row" : "tch-sec-h"}>{v3 ? <h2 className="th-h2">From the community</h2> : <h2>From the community</h2>}<span className="cv cv-home"><a className="pill pri" href="/discussions/new">＋ New post</a></span></div>
    <div className="cv cv-home">
    {kinds.length > 0 && <div className="bar"><div className="flt" role="group" aria-label="Filter by flair">
      <button type="button" className="chip" aria-pressed={!fl} onClick={() => setFl("")}>All</button>
      {kinds.map(k => <button key={k} type="button" className="chip" aria-pressed={fl === k} onClick={() => setFl(fl === k ? "" : k)}>{FLAIR[k]}</button>)}</div></div>}
    {shown.length ? shown.map(p => { const href = `/discussions/${p.slug}`;
      return <article key={p.slug} className="post">
        <div className="meta"><Av n={p.who}/><b><a className="nm" href={memberHref(p.who)}>{p.who}</a></b>{p.playsIt && <span className="own">{CW.owns}</span>}<span className="dot">{p.ago}</span></div>
        <h3><a href={href}>{p.title}</a></h3>
        {(p.flair || p.paddle) && <div className="tags"><Flair k={p.flair}/>{p.paddle && <a className="pchip" href={p.paddle.href}>{p.paddle.pic ? <img src={p.paddle.pic} alt="" loading="lazy"/> : CW.icon}{p.paddle.name}</a>}</div>}
        {p.excerpt && <p className="ex">{p.excerpt}</p>}
        <div className="acts"><a className="act" href={`${href}#replies`}>{p.replies ? plural(p.replies, "reply", "replies") : "Reply"}</a></div>
      </article>; })
      : <div className="empty">{posts.length ? "No posts here yet." : "No posts yet. Be the first."}</div>}
    <div className="more"><a className="pill" href="/discussions">See all discussions</a></div>
  </div></section>;
}
