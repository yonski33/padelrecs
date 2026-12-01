"use client";
// PickleballRecs community hub (owner mock "Community hub _forum", 2026-12-01): the mock's markup and class names (ph1, flr,
// bar2/tabs2, tl2/tr2, pg2, rcol cards) and its own stylesheet (pop-fh.css, scoped to .pkf), filled with the forum threads
// (forum-data.ts). Filters, tabs, search and pages are client-side; every thread row is in the HTML. Only types that have
// posts get a chip. Real counts only.
import { useEffect, useMemo, useState } from "react";
import { KIND, type ForumKind } from "../../../lib/thread/forum";
import { th } from "../../../lib/thread/look";

export type HubRow = { slug: string; kind: ForumKind; title: string; who: string; ago: string; pinned?: boolean; /** the paddle photo, on its reviews thread */ pic?: string | null; rackets: { name: string; href: string }[];
  replies: number; lastWho: string; lastAgo: string; lastAt: string; week: number };
export type HubPaddle = { name: string; href: string; pic: string | null; band: string };
const PAGE = 20;
const CAV = ["#ccfbf1", "#fce7f3", "#fde68a", "#e0f2fe", "#ede9fe", "#dcfce7", "#ffedd5", "#fee2e2"];
const cavOf = (n: string) => CAV[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % CAV.length]!;
const pop = (h: string) => `${th(h)}?view=pop`;
const Cav = ({ n, size }: { n: string; size: number }) => <span className="cav" style={{ width: size, height: size, background: cavOf(n), fontSize: Math.round(size * .42) }}>{(n.trim()[0] ?? "?").toUpperCase()}</span>;

export function ForumHub({ rows, paddles }: { rows: HubRow[]; paddles: HubPaddle[] }) {
  const [fl, setFl] = useState<ForumKind | "">(""), [tab, setTab] = useState<"latest" | "un" | "top">("latest"), [q, setQ] = useState(""), [page, setPage] = useState(1);
  // "See all <paddle> threads" from a paddle page arrives with ?q=<paddle>.
  useEffect(() => { const w = new URLSearchParams(location.search).get("q"); if (w) setQ(w); }, []);
  const un = rows.filter(r => r.kind === "question" && r.replies === 0).length;
  const kinds = (Object.keys(KIND) as ForumKind[]).filter(k => rows.some(r => r.kind === k));
  const shown = useMemo(() => { const w = q.trim().toLowerCase();
    // Paddle reviews (owner 2026-12-01) live in their own section: a pinned thread per paddle, not in All posts.
    let l = rows.filter(r => (fl ? r.kind === fl : !r.pinned) && (tab !== "un" || (r.kind === "question" && r.replies === 0)) && (!w || r.title.toLowerCase().includes(w) || r.rackets.some(p => p.name.toLowerCase().includes(w))));
    if (tab === "top") l = l.filter(r => r.week > 0).sort((a, b) => b.week - a.week);
    return l; }, [rows, fl, tab, q]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)), cur = Math.min(page, pages);
  const go = (n: number) => { setPage(n); window.scrollTo({ top: 0, behavior: "smooth" }); };
  return <div className="pkf">
    <div className="fl two wide"><div id="ccenter">
      <div className="ph1"><div><h1>The <span className="hl">community</span></h1></div><a className="btnp" href={pop("/forum/new")} style={{ marginLeft: "auto" }}>+ New post</a>
        <p>Ask a question, share a tip, review your paddle or show your bag. Players who own the paddles answer.</p></div>
      <div className="flr"><button type="button" aria-pressed={!fl} onClick={() => { setFl(""); setPage(1); }}>All posts</button>
        {kinds.map(k => <button key={k} type="button" aria-pressed={fl === k} onClick={() => { setFl(k); setPage(1); }}>{KIND[k].chip}</button>)}</div>
      <div className="bar2"><div className="tabs2" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "latest"} onClick={() => { setTab("latest"); setPage(1); }}>Latest</button>
        <button type="button" role="tab" aria-selected={tab === "un"} onClick={() => { setTab("un"); setPage(1); }}>Unanswered {un > 0 && <em>{un}</em>}</button>
        <button type="button" role="tab" aria-selected={tab === "top"} onClick={() => { setTab("top"); setPage(1); }}>Top this week</button></div>
        <input className="fs" type="search" placeholder="Search the community…" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} aria-label="Search threads"/></div>
      <div className="tl2">{shown.length ? shown.map((r, i) => <div key={r.slug} className="tr2" hidden={i < (cur - 1) * PAGE || i >= cur * PAGE}>
        {r.pinned && r.pic ? <span className="cav pthumb" style={{ width: 36, height: 36 }}><img src={r.pic} alt="" loading="lazy"/></span> : <Cav n={r.who} size={36}/>}
        <span className="tt2"><a className="ttl" href={pop(`/forum/${r.slug}`)}>{r.title}</a>
          <small><span className="ty" style={{ background: KIND[r.kind].bg, color: KIND[r.kind].fg }}>{KIND[r.kind].label}</span>
            <span>{r.pinned ? `📌 Pinned · latest ${r.ago}` : `${r.who} · ${r.ago}`}</span>
            {r.rackets.length > 0 && <span className="tp2s">Paddles: {r.rackets.map((p, k) => <span key={p.href}>{k > 0 && ", "}<a className="plink" href={pop(p.href)}>{p.name}</a></span>)}</span>}</small></span>
        <a className="st2" href={pop(`/forum/${r.slug}`)}><b>{r.replies}</b>{r.pinned ? (r.replies === 1 ? "post" : "posts") : r.replies === 1 ? "reply" : "replies"}</a>
        <span className="lr"><Cav n={r.lastWho} size={22}/><small>{r.lastAgo}</small></span>
      </div>) : <p className="empty2" style={{ padding: 18 }}>{tab === "un" ? "Every question has an answer. Nice." : rows.length ? "No posts match that yet." : "No posts yet. Start the first one with + New post."}</p>}</div>
      {pages > 1 && <nav className="pg2" aria-label="Pages">{Array.from({ length: pages }, (_, k) => k + 1).filter(n => n <= 3 || n === pages || Math.abs(n - cur) <= 1).map((n, k, a) =>
        <span key={n} style={{ display: "contents" }}>{k > 0 && n - a[k - 1]! > 1 && <span>…</span>}{n === cur ? <span aria-current="page">{n}</span> : <a href={`#p${n}`} onClick={e => { e.preventDefault(); go(n); }}>{n}</a>}</span>)}
        {cur < pages && <a href={`#p${cur + 1}`} onClick={e => { e.preventDefault(); go(cur + 1); }}>Next ›</a>}</nav>}
    </div>
      <aside id="cright" className="sticky rcol">{paddles.length > 0 && <div className="card"><span className="h">Paddles people talk about</span>
        {paddles.map(p => <a key={p.href} className="pp2" href={pop(p.href)}><span className="pt" style={{ background: p.band }}>{p.pic ? <img src={p.pic} alt="" loading="lazy"/> : null}</span><span>{p.name}</span><em>›</em></a>)}
        <a className="allr" href={pop("/paddles")}>All paddles ›</a></div>}
        <div className="card rules2"><span className="h">House rules</span><ul><li>Say your level and what you play</li><li>Tag the paddles you mention</li><li>No brand reps posting as players</li><li>Be kind to beginners</li></ul></div></aside>
    </div></div>;
}
