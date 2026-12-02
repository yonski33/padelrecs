"use client";
// PickleballRecs member profile in the live design (owner mock "Member profile (live homepage style)", 2026-12-02): the mock's
// markup and class names (crumbs, prof/bigav/badges/pacts, stats, tabs, q/pchip/tt/r, sn/on, pv/vd, bag, facts) and its own
// stylesheet (community-member.css, scoped to .lvm). Adjusted to Google's profile-page rules (every value is real and shown):
// no Follow button or followers (no follow feature), no "plays N times a week", bio or "Played before" (not stored).
import { useState } from "react";
import { avOf, ini } from "./community-hub";

export type MemberView = { name: string; badges: { text: string; tone: "" | "lv" | "g" }[]; posts: number; replies: number; rated: number;
  postRows: { href: string; tag: string; fg: string; bg: string; ago: string; paddle: { name: string; href: string; pic: string | null } | null; title: string; replies: number }[];
  replyRows: { text: string; on: { title: string; href: string }; ago: string }[];
  votes: { href: string; name: string; pic: string | null; take: string; tone: "l" | "m" | "n" }[];
  bag: { href: string; name: string; pic: string | null; note: string }[]; about: [string, string][] };

export function CommunityMember({ d }: { d: MemberView }) {
  const [tab, setTab] = useState<"posts" | "replies" | "votes">(d.postRows.length ? "posts" : d.replyRows.length ? "replies" : "votes"), [msg, setMsg] = useState("");
  const share = () => { navigator.clipboard?.writeText(location.href).then(() => { setMsg("Profile link copied"); window.setTimeout(() => setMsg(""), 1900); }, () => {}); };
  const tabs: ["posts" | "replies" | "votes", string, number][] = [["posts", "Posts", d.postRows.length], ["replies", "Replies", d.replyRows.length], ["votes", "Paddle votes", d.votes.length]];
  return <div className="lvm"><main className="wrap">
    <div className="crumbs"><a href="/forum">Community</a>{` › Members › ${d.name}`}</div>
    <div className="lay"><div>
      <section className="panel"><div className="prof"><span className="bigav" style={{ background: avOf(d.name) }}>{ini(d.name)}</span><div>
        <h1>{d.name}</h1>{d.badges.length > 0 && <div className="badges">{d.badges.map(b => <span key={b.text} className={`b${b.tone ? ` ${b.tone}` : ""}`}>{b.text}</span>)}</div>}</div>
        <div className="pacts"><button type="button" className="btn" onClick={share}>Share profile</button></div></div>
        <div className="stats"><div><b>{d.posts}</b><small>{d.posts === 1 ? "post" : "posts"}</small></div><div><b>{d.replies}</b><small>{d.replies === 1 ? "reply" : "replies"}</small></div>
          <div><b>{d.rated}</b><small>{d.rated === 1 ? "paddle voted on" : "paddles voted on"}</small></div></div></section>
      <section className="panel"><div className="tabs" role="tablist" id="tabs">{tabs.filter(t => t[2] > 0).map(([k, l]) =>
        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
        {/* Every tab's rows are in the HTML (search engines read them); the others are hidden. */}
        <div id="tl">
          <div hidden={tab !== "posts"}>{d.postRows.map(p => <div key={p.href} className="q"><div><div className="h"><span className="tq" style={{ color: p.fg, background: p.bg }}>{p.tag}</span><span>{p.ago}</span>
            {p.paddle && <a className="pchip" href={p.paddle.href}>{p.paddle.pic ? <img src={p.paddle.pic} alt=""/> : "🏓"}{p.paddle.name}</a>}</div><a className="tt" href={p.href}>{p.title}</a></div>
            <a className="r" href={p.href}><b>{p.replies}</b><small>{p.replies === 1 ? "reply" : "replies"}</small></a></div>)}</div>
          <div hidden={tab !== "replies"}>{d.replyRows.map((r, i) => <div key={i} className="q" style={{ gridTemplateColumns: "1fr" }}><div><p className="sn" style={{ margin: 0 }}>{`“${r.text}”`}</p>
            <span className="on">Replied on <a href={r.on.href}>{r.on.title}</a>{` · ${r.ago}`}</span></div></div>)}</div>
          <div hidden={tab !== "votes"}>{d.votes.map(v => <a key={v.href} className="pv" href={v.href} style={{ textDecoration: "none" }}>{v.pic ? <img src={v.pic} alt=""/> : <span/>}
            <div><strong>{v.name}</strong></div><span className={`vd ${v.tone}`}>{v.take}</span></a>)}</div>
        </div></section>
    </div>
    <aside>
      {d.bag.length > 0 && <div className="panel bag"><h3>In the bag</h3>{d.bag.map(b => <a key={b.href} href={b.href}>{b.pic ? <img src={b.pic} alt=""/> : <span/>}<span><strong>{b.name}</strong><small>{b.note}</small></span></a>)}</div>}
      <div className="panel facts"><h3>About</h3>{d.about.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
    </aside></div>
  </main><div className={`toast${msg ? " on" : ""}`} role="status">{msg}</div></div>;
}
