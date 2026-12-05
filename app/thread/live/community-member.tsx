"use client";
// PickleballRecs member profile (/discussions/members/<name>) in the refreshed look (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02, prototype/profile.html): header (initials, name, Member badge, level and format, joined, Share profile, stats),
// tabs with counts (Posts, Replies, Paddle votes), "In the bag" and "About" on the side. A guest (a name with no account)
// gets the same page without the Member badge, plus "Is this you? Sign in to keep this name". Real values only: no bio
// (not stored), no follow or followers.
import { CW } from "../../../lib/thread/community-words";
import { useState } from "react";
import type { ForumKind } from "../../../lib/thread/forum";
import { Flair, avOf, ini, copyLink, plural, useToast } from "./community-ui";

type Pad = { name: string; href: string; pic: string | null };
export type MemberView = { name: string; member: boolean; level: string | null; side: string | null; joined: string | null; posts: number; replies: number; rated: number;
  postRows: { href: string; flair: ForumKind | null; ago: string; paddle: Pad | null; title: string; excerpt: string; replies: number }[];
  replyRows: { text: string; to: string | null; on: { title: string; href: string }; ago: string }[];
  votes: { href: string; name: string; pic: string | null; take: string; tone: "l" | "m" | "n"; note: string; ago: string }[];
  bag: { href: string; name: string; pic: string | null; note: string }[]; about: [string, string][] };
const DOT = { l: "#22c55e", m: "#facc15", n: "#ef4444" } as const;

export function CommunityMember({ d }: { d: MemberView }) {
  type Tab = "posts" | "replies" | "votes";
  const [tab, setTab] = useState<Tab>(d.postRows.length || (!d.replyRows.length && !d.votes.length) ? "posts" : d.replyRows.length ? "replies" : "votes"), toast = useToast();
  const tabs: [Tab, string, number][] = [["posts", "Posts", d.postRows.length], ["replies", "Replies", d.replyRows.length], ["votes", `${CW.Item} votes`, d.votes.length]];
  const empty = <div className="empty">Nothing here yet.</div>;
  return <div className="cv"><div className="page">
    <main style={{ paddingTop: 0 }}>
      <div className="crumbs"><a href="/discussions">Discussions</a>{` › Members › ${d.name}`}</div>
      <section className="panel"><div className="prof"><span className="big" style={{ background: avOf(d.name), color: "#fff" }} aria-hidden="true">{ini(d.name)}</span>
        <div className="nm"><h1>{d.name}</h1><div className="sub">{d.member && <span className="mem">✓ Member</span>}
          {(d.level || d.side) && <span>{d.level && <b>{d.level}</b>}{d.level && d.side ? " · " : ""}{d.side?.toLowerCase()}</span>}
          {d.joined && <span>{`Joined ${d.joined}`}</span>}</div></div>
        <button type="button" className="pill" onClick={() => copyLink(location.pathname, toast.show)}>Share profile</button></div>
        {!d.member && <p className="claim">Is this you? <a href="/account">Sign in</a> to keep this name.</p>}
        <div className="stats2"><span><b>{d.posts}</b>{d.posts === 1 ? "post" : "posts"}</span><span><b>{d.replies}</b>{d.replies === 1 ? "reply" : "replies"}</span>
          <span><b>{d.rated}</b>{d.rated === 1 ? `${CW.item} vote` : `${CW.item} votes`}</span></div></section>
      <section className="panel"><div className="tabs" role="tablist">{tabs.map(([k, l, n]) =>
        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}<em>{n}</em></button>)}</div>
        {/* Every tab's rows are in the HTML (search engines read them); the others are hidden. */}
        <div hidden={tab !== "posts"}>{d.postRows.length ? d.postRows.map(p => <div key={p.href} className="it"><h2><a href={p.href}>{p.title}</a></h2>
          {(p.flair || p.paddle) && <div className="tags"><Flair k={p.flair}/>{p.paddle && <a className="pchip" href={p.paddle.href}>{p.paddle.pic ? <img src={p.paddle.pic} alt=""/> : CW.icon}{p.paddle.name}</a>}</div>}
          {p.excerpt && <p>{p.excerpt}</p>}<div className="ft"><span>{p.ago}</span><span>{`${plural(p.replies, "reply", "replies")}`}</span></div></div>) : empty}</div>
        <div hidden={tab !== "replies"}>{d.replyRows.length ? d.replyRows.map((r, i) => <div key={i} className="it">
          <div className="ctx">{r.to ? `Replied to ${r.to} on ` : "Replied on "}<a href={r.on.href}>{r.on.title}</a></div><p>{r.text}</p><div className="ft"><span>{r.ago}</span></div></div>) : empty}</div>
        <div hidden={tab !== "votes"}>{d.votes.length ? d.votes.map(v => <a key={v.href} className="it vt" href={v.href}>{v.pic ? <img src={v.pic} alt=""/> : <span className="ph0"/>}
          <span className="x"><b>{v.name}</b><small>{`Voted ${v.ago}`}</small>{v.note && <p>{v.note}</p>}</span>
          <span className="vb"><i style={{ background: DOT[v.tone] }}/>{v.take}</span></a>) : empty}</div>
      </section>
    </main>
    <aside className="show-m"><div className="side">
      {d.bag.length > 0 && <div className="card"><h3>{CW.bag}</h3>{d.bag.map(b => <a key={b.href} className="bag" href={b.href}>{b.pic ? <img src={b.pic} alt=""/> : <span className="ph0"/>}
        <span><b>{b.name}</b><small>{b.note}</small></span></a>)}</div>}
      <div className="card"><h3>About</h3><dl className="facts">{d.about.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
    </div></aside>
  </div>{toast.node}</div>;
}
