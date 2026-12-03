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
export function HomeCommunity({ posts, v3 = false }: { posts: HubPost[]; v3?: boolean }) {
  const [fl, setFl] = useState<ForumKind | "">("");
  const shown = posts.filter(p => !fl || p.flair === fl).slice(0, SHOW);
  // Only the flairs that have posts, in the composer's order.
  const kinds = FLAIR_PICK.filter(k => posts.some(p => p.flair === k));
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
