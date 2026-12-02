"use client";
// PickleballRecs paddle page, community focus, in the live design (owner mock "Paddle page, community focus (live homepage
// style)", 2026-12-02): the mock's markup and class names (crumbs, hero/pimg/meta/sum/praise/op/acts/owners, ph, tldr, ver/vb,
// votes2, ask/tabs/q, ys/vthumb/thumb, bl, ex, sim, aside buy/ownbox/navy/cm/web) and its own stylesheet (community-paddle.css,
// scoped to .lvp). Real data only (community-paddle-body.tsx). The overall vote uses the live voting (thread-poll,
// racket-votes); "How it plays" is the live page's own vote boxes (TraitVotes); the discussion is the community feed for this
// paddle and posts to its page. "I play this paddle" is a per-browser setting (the mock's toast: your posts here then carry
// the "Plays it" badge).
import { useEffect, useRef, useState } from "react";
import { sendVote, loadProfile } from "../../quick-vote";
import { TraitVotes } from "./trait-votes";
import type { TraitSeed } from "../../../lib/thread/trait-seed";
import type { TraitGroup } from "../../../lib/thread/traits";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";
import { useAccount } from "./use-account";
import { avOf, ini } from "./community-hub";
import type { ForumKind } from "../../../lib/thread/forum";

export type PdPost = { href: string; kind: ForumKind; who: string; ago: string; playsIt: boolean; title: string; body: string | null; first: { who: string; body: string; playsIt: boolean } | null; replies: number };
export type PdVideo = { who: string; take: "Loved it" | "Mixed" | "Not for me"; date: string; text: string; url: string; video: string | null; len: string | null; pic: string | null; noEmbed?: boolean };
export type PdBlog = { who: string; take: "Loved it" | "Mixed" | "Not for me"; date: string; text: string; url: string };
export type CommunityPaddleView = {
  id: string; name: string; short: string; brand: { name: string; href: string } | null; pic: string | null; rank: string | null; pills: string[]; sum: string | null; praise: string | null;
  pos: number; mix: number; neg: number; price: { amount: string | null; label: string; url: string; rel: string } | null;
  owners: number; ownerNames: string[]; answered: number;
  tldr: string | null; reviewsCounted: number; seed: TraitSeed | null; groups: TraitGroup[]; traitsTitle: string;
  posts: PdPost[]; postsAll: { href: string; n: number }; videos: PdVideo[]; blogs: PdBlog[];
  experts: { badge: string; outlet: string; title: string; pick: string | null; date: string; url: string }[];
  similar: { href: string; name: string; pic: string | null; line: string | null; pos: number; mix: number; neg: number }[];
  shops: { shop: string; price: string; url: string; rel: string }[]; ranked: { rank: number; label: string; href: string }[];
  latest: { who: string; ago: string; head: string; text: string }[]; web: { sub: string; title: string; text: string; url: string }[];
};
type K = "positive" | "mixed" | "negative";
const Av = ({ n }: { n: string }) => <span className="av" style={{ background: avOf(n) }}>{ini(n)}</span>;
const Bar = ({ p }: { p: { pos: number; mix: number; neg: number } }) => <div className="bar"><i style={{ flex: p.pos, background: "#22c55e" }}/><i style={{ flex: p.mix, background: "#facc15" }}/><i style={{ flex: p.neg, background: "#ef4444" }}/></div>;
const TAG: Partial<Record<ForumKind, [string, string]>> = { question: ["QUESTION", ""], review: ["PLAYER REVIEW", " r"], tip: ["TIP", " t"] };
const OWN_KEY = (id: string) => `pb-plays:${id}`;
const FIRST = 5, SHOW = 3;

function Videos({ list }: { list: PdVideo[] }) {
  const play = usePlay(), [n, setN] = useState(SHOW);
  return <>{list.slice(0, n).map(y => { const clip = clipOf({ kind: "youtube", url: y.url, video: y.video, creator: y.who, noEmbed: y.noEmbed });
    return <div key={y.url} className="ys"><div><div className="h"><b>{y.who}</b><span className={`sl ${y.take === "Loved it" ? "l" : "m"}`}>{y.take}</span><span className="yt">▶ YouTube</span><span>{`· ${y.date}`}</span></div>
      <p>{y.text}</p><a className="wyt2" href={y.url} target="_blank" rel="noopener nofollow">Watch on YouTube ↗</a></div>
      <div className="vthumb"><a className="thumb" href={y.url} target="_blank" rel="noopener nofollow" aria-label={`Play ${y.who} review`} onClick={playClick(play, clip)}>
        {y.pic ? <img src={y.pic} alt="" loading="lazy"/> : null}<span className="who">{y.who}</span><span className="pl">▶</span>{y.len && <span className="du">{y.len}</span>}</a></div></div>; })}
    <div className="more" id="ymore">{list.length > n && <button type="button" onClick={() => setN(x => x + SHOW)}>Show more ↓</button>}</div></>;
}

export function CommunityPaddle({ d }: { d: CommunityPaddleView }) {
  const me = useAccount(), token = useRef(""), [own, setOwn] = useState(false), [toast, setToast] = useState(""), [tab, setTab] = useState<"all" | "question" | "review" | "tip" | "un">("all");
  const [q, setQ] = useState(""), [name, setName] = useState(""), [busy, setBusy] = useState(false), [mine, setMine] = useState<PdPost[]>([]), [bn, setBn] = useState(SHOW);
  const [votes, setVotes] = useState<Record<K, number> | null>(null), [myVote, setMyVote] = useState<K | null>(null);
  const say = (t: string) => { setToast(t); window.setTimeout(() => setToast(""), 1900); };
  useEffect(() => { try { setOwn(localStorage.getItem(OWN_KEY(d.id)) === "1"); } catch { /* private mode */ } }, [d.id]);
  useEffect(() => { fetch(`/api/comments?page=${encodeURIComponent(`racket:${d.id}`)}&token=1`, { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, [d.id]);
  const load = () => fetch(`/api/thread-poll?racket=${encodeURIComponent(d.id)}`, { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { votes?: Record<K, number>; mine?: number | null } | null) => { if (!b?.votes) return; setVotes(b.votes); setMyVote(b.mine ? (b.mine >= 4 ? "positive" : b.mine === 3 ? "mixed" : "negative") : null); }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [d.id]);
  const RATING: Record<K, number> = { positive: 5, mixed: 3, negative: 1 };
  const vote = async (k: K) => { const was = myVote; setMyVote(myVote === k ? null : k);
    try { if (was === k) await fetch(`/api/racket-votes?racket=${encodeURIComponent(d.id)}`, { method: "DELETE" }); else { await sendVote(d.id, RATING[k], loadProfile()); say("Vote counted. Now tap how it plays below."); } await load(); }
    catch { setMyVote(was); } };
  const n = (k: K) => (k === "positive" ? d.pos : k === "mixed" ? d.mix : d.neg) + (votes?.[k] ?? 0), total = n("positive") + n("mixed") + n("negative");
  const toggleOwn = () => { const v = !own; setOwn(v); try { localStorage.setItem(OWN_KEY(d.id), v ? "1" : "0"); } catch { /* private mode */ } if (v) say("Added. Your posts here show a “Plays it” badge."); };
  const go = (id: string) => { document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); if (id === "ask") window.setTimeout(() => document.getElementById("qin")?.focus({ preventScroll: true }), 400); };
  const ask = async () => { const t = q.trim(); if (busy) return; if (t.length < 8) { document.getElementById("qin")?.focus(); say("Write something first"); return; }
    if (!me && !name.trim()) { say("Add your name first"); return; }
    setBusy(true);
    try { const kind: ForumKind = /\?\s*$/.test(t) ? "question" : "discussion";
      const r = await fetch("/api/comments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page: `racket:${d.id}`, alias: me?.name ?? name.trim(), body: t,
        postType: kind, playsIt: own, formToken: token.current, website: "" }) });
      const b = await r.json().catch(() => ({})) as { status?: string; error?: string };
      if (r.status === 201 && b.status === "approved") { setMine(m => [{ href: "/forum", kind, who: me?.name ?? name.trim(), ago: "just now", playsIt: own, title: t, body: null, first: null, replies: 0 }, ...m]); setQ(""); setTab("all"); say("Posted to the discussion"); }
      else say(r.ok ? "Thanks! It shows once it's checked." : b.error ?? "Could not post that. Try again?");
    } catch { say("Could not post that. Try again?"); } finally { setBusy(false); } };
  const posts = [...mine, ...d.posts].filter(p => tab === "all" || (tab === "un" ? p.kind === "question" && p.replies === 0 : p.kind === tab));
  const row = (p: PdPost, i: number) => { const ty = TAG[p.kind] ?? ["POST", " t"], un = p.kind === "question" && p.replies === 0;
    return <div key={`${p.href}-${i}`} className="q"><Av n={p.who}/><div><div className="h"><span className={`tq${ty[1]}`}>{ty[0]}</span><b>{p.who}</b>{p.playsIt && <span className="own">Plays it</span>}<span>{p.ago}</span></div>
      <p className="tt">{p.title}</p>{p.body && <p className="bd">{p.body}</p>}
      {p.first && <div className="ans"><b>{`${p.first.who}${p.first.playsIt ? " (plays it)" : ""}:`}</b>{` ${p.first.body}`}</div>}</div>
      <div className="r">{un ? <><span className="no">No answers yet</span><a href={`${p.href}#reply`}>Answer first ›</a></> : p.replies ? <a href={p.href}>{`${p.replies} ${p.replies === 1 ? "reply" : "replies"} · Read ›`}</a> : <a href={`${p.href}#reply`}>Reply ›</a>}</div></div>; };
  const VB: [K, string, string, string][] = [["positive", "Loved it", "#d1f5d0", "#22c55e"], ["mixed", "Mixed", "#fbefb9", "#facc15"], ["negative", "Not for me", "#fddcd3", "#ef4444"]];
  return <VideoProvider><div className="lvp"><main className="wrap">
    <div className="crumbs"><a href="/paddles">Paddles</a>{d.brand && <>{" › "}<a href={d.brand.href}>{d.brand.name}</a></>}{` › ${d.short}`}</div>
    <div className="lay"><div>
      <section className="panel"><div className="hero"><div className="pimg">{d.pic && <img src={d.pic} alt={d.name}/>}</div><div>
        <div className="meta">{d.rank && <span className="rk">{d.rank}</span>}{d.pills.map(p => <span key={p} className="pill">{p}</span>)}</div>
        <h1>{d.name}</h1>{d.sum && <p className="sum">{d.sum}</p>}{d.praise && <span className="praise" id="spinv">{d.praise}</span>}
        <div className="op" style={{ marginTop: 14 }}><div><b className="n">{`${total} player opinions`}</b><Bar p={{ pos: n("positive"), mix: n("mixed"), neg: n("negative") }}/>
          <small>{`${n("positive")} loved · ${n("mixed")} mixed · ${n("negative")} not for me`}</small></div>
          {d.price && <div className="price">{d.price.amount && <strong>{d.price.amount}</strong>}<a className="mono" href={d.price.url} target="_blank" rel={d.price.rel}>{d.price.label}</a></div>}</div>
        <div className="acts"><button type="button" className="btn n" aria-pressed={own} onClick={toggleOwn}>{own ? "✓ You play this paddle" : "✓ I play this paddle"}</button>
          <button type="button" className="btn y" onClick={() => go("ask")}>Join the discussion</button><button type="button" className="btn" onClick={() => go("say")}>See what players say</button></div>
        {(d.owners > 0 || d.answered > 0) && <div className="owners">{d.ownerNames.length > 0 && <span className="avs" id="avs">{d.ownerNames.map(w => <Av key={w} n={w}/>)}</span>}
          <span>{d.owners > 0 && <><b style={{ color: "var(--ink)" }}>{`${d.owners} ${d.owners === 1 ? "player" : "players"}`}</b>{d.owners === 1 ? " here plays this paddle" : " here play this paddle"}</>}{d.owners > 0 && d.answered > 0 && " · "}
            {d.answered > 0 && `${d.answered} ${d.answered === 1 ? "question" : "questions"} answered`}</span></div>}
      </div></div></section>
      <section className="panel" id="say"><div className="ph"><h2><span className="ic">💬</span>What players say</h2><small>{`From ${total} player opinions${d.reviewsCounted ? ` and ${d.reviewsCounted} reviews` : ""}`}</small></div>
        {d.tldr && <div className="tldr"><b>TL;DR from player posts</b>{d.tldr}</div>}
        <div className="ver" id="ver"><h4>Played it? How was it overall? <small>{`${total} votes`}</small></h4>{VB.map(([k, l, bg, dot]) => { const me2 = myVote === k;
          return <button key={k} type="button" className={`vb${me2 ? " me" : ""}`} aria-pressed={me2} onClick={() => vote(k)}><i style={{ width: `${total ? Math.round(100 * n(k) / total) : 0}%`, background: bg }}/>
            <span className="d" style={{ background: dot }}/><span className="l">{`${l}${me2 ? " · your vote" : ""}`}</span><span className="n"><b>{n(k)}</b> votes</span></button>; })}</div>
        {d.groups.length > 0 && <div className="pd-traits"><TraitVotes id={d.id} seed={d.seed} groups={d.groups} title={d.traitsTitle} tieNone/></div>}
        <div className="vfoot"><span>Tap the options that match how it plays for you. Your votes update these counts.</span></div></section>
      <section className="panel" id="ask"><div className="ph"><h2><span className="ic">💬</span>{`${d.name} discussion`}</h2><small>Reviews, tips and questions from players</small></div>
        <div className="ask"><input id="qin" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === "Enter") ask(); }} placeholder={`Share a review, a tip or a question about the ${d.short}…`} aria-label="Your post" maxLength={2000}/>
          {!me && q.trim() && <input className="nm" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={40}/>}
          <button type="button" className="btn n" disabled={busy} onClick={ask}>{busy ? "…" : "Post"}</button></div>
        <div className="tabs" role="tablist">{([["all", "All"], ["question", "Questions"], ["review", "Player reviews"], ["tip", "Tips"], ["un", "Unanswered"]] as const).map(([k, l]) =>
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
        <div id="ql">{posts.length ? posts.slice(0, FIRST).map(row) : <p style={{ color: "var(--muted)", padding: "10px 0" }}>{d.posts.length ? "Nothing here yet." : "No posts yet. Ask the first question."}</p>}</div>
        {d.postsAll.n > 0 && <a className="seeall" href={d.postsAll.href}>{`See all ${d.postsAll.n} ${d.postsAll.n === 1 ? "post" : "posts"} about the ${d.short} →`}</a>}</section>
      {d.videos.length > 0 && <section className="panel"><div className="ph"><h2><span className="ic">▶</span>Latest YouTube review summaries</h2><small>{`${d.videos.length} ${d.videos.length === 1 ? "review" : "reviews"} summed up`}</small></div>
        <div id="yl"><Videos list={d.videos}/></div></section>}
      {d.blogs.length > 0 && <section className="panel"><div className="ph"><h2><span className="ic">✎</span>Latest blog review summaries</h2><small>{`${d.blogs.length} blog ${d.blogs.length === 1 ? "test" : "tests"} summed up`}</small></div>
        <div id="bll">{d.blogs.slice(0, bn).map(b => <div key={b.url} className="bl"><div className="h"><b>{b.who}</b><span className={`sl ${b.take === "Loved it" ? "l" : "m"}`}>{b.take}</span><span className="bt">✎ Blog</span><span>{`· ${b.date}`}</span></div>
          <p>{b.text}</p><a className="wyt2" href={b.url} target="_blank" rel="noopener nofollow">Read the review ↗</a></div>)}</div>
        <div className="more" id="bmore">{d.blogs.length > bn && <button type="button" onClick={() => setBn(x => x + SHOW)}>Show more ↓</button>}</div></section>}
      {d.experts.length > 0 && <section className="panel"><div className="ph"><h2><span className="ic">★</span>Expert picks</h2><small>{`On ${d.experts.length} expert ${d.experts.length === 1 ? "list" : "lists"}`}</small></div>
        <div id="exl">{d.experts.map(x => <div key={x.url} className="ex"><span className="badge">{x.badge}</span><div><strong>{`${x.outlet} · ${x.title}`}</strong>{x.pick && <span className="pick">Listed as <b>{x.pick}</b></span>}<small>{x.date}</small></div>
          <a href={x.url} target="_blank" rel="noopener nofollow">See the list ↗</a></div>)}</div></section>}
      {d.similar.length > 0 && <section className="panel"><div className="ph"><h2>Players also compare</h2><small>Similar paddles players look at</small></div>
        <div id="sim">{d.similar.map(s => <a key={s.href} className="sim" href={s.href} style={{ textDecoration: "none" }}>{s.pic ? <img src={s.pic} alt=""/> : <span/>}<div><strong>{s.name}</strong>{s.line && <span className="d">{s.line}</span>}</div>
          <div><b style={{ fontSize: 13 }}>{`${s.pos + s.mix + s.neg} player opinions`}</b><Bar p={s}/><small>{`${s.pos} loved · ${s.mix} mixed · ${s.neg} not for me`}</small></div></a>)}</div></section>}
    </div>
    <aside>
      {(d.price || d.shops.length > 0) && <div className="panel buy"><h3>Where to buy</h3>{d.price?.amount && <strong>{d.price.amount}</strong>}
        {d.price && <a className="mono" href={d.price.url} target="_blank" rel={d.price.rel}>{d.price.label}</a>}
        {d.shops.map(s => <div key={s.shop} className="shop"><span>{s.shop}</span><a className="mono" href={s.url} target="_blank" rel={s.rel}>{`${s.price} ↗`}</a></div>)}
        <small>Affiliate links. A commission never changes what players say.</small></div>}
      <div className="panel ownbox"><h3>Play this paddle?</h3><p>Tell other players how it plays. It takes a minute and helps people at your level.</p>
        <button type="button" className="btn n" onClick={() => go("say")}>Vote on how it plays</button><button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => go("ask")}>Write a quick review</button></div>
      {d.ranked.length > 0 && <div className="panel navy"><h3>Ranked in</h3>{d.ranked.map(r => <a key={r.href} href={r.href}><b>{`#${r.rank}`}</b><span className="p">{r.label}</span>→</a>)}</div>}
      {d.latest.length > 0 && <div className="panel"><h3>Latest from the comments</h3><div id="lc">{d.latest.map((c, i) => <div key={i} className="cm"><div className="h"><b>{c.who}</b>{` · ${c.ago}`}</div><b>{c.head}</b><br/>{c.text}</div>)}</div></div>}
      {d.web.length > 0 && <div className="panel"><h3>New from around the web</h3>{d.web.map(w => <div key={w.url} className="web"><span className="rd">Reddit</span> <small>{w.sub}</small><br/>
        <a href={w.url} target="_blank" rel="noopener nofollow"><b>{w.title}</b></a><br/>{w.text}</div>)}</div>}
    </aside></div>
  </main>
  <div className={`toast${toast ? " on" : ""}`} role="status">{toast}</div></div></VideoProvider>;
}
