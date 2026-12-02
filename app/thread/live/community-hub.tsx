"use client";
// PickleballRecs community hub in the live design (owner mock "Community page (live homepage style)", 2026-12-02): the mock's
// markup and class names (top/hl, compose, panel, bar2/tabs, flairs/chip, q rows, pg, aside panels) and its own stylesheet
// (community-hub.css, scoped to .lvc), filled with the real posts (forum-data.ts). Every row is in the HTML; tabs, chips,
// search and pages are client-side. The compose box posts a short post (a comment with a type, drizzle/0043) on the tagged
// paddle's page, or on the community's own page when no paddle is tagged. Real counts only.
import { useEffect, useMemo, useRef, useState } from "react";
import { KIND, KIND_ORDER, memberHref, type ForumKind } from "../../../lib/thread/forum";
import { useAccount } from "./use-account";

export type HubPost = { slug: string; kind: ForumKind; title: string; who: string; ago: string; playsIt: boolean; paddle: { name: string; pic: string | null; href: string } | null;
  first: { who: string; body: string; playsIt: boolean } | null; replies: number };
export type HubPaddle = { id: string; name: string; pic: string | null; href: string };
export type HubSide = { talked: { name: string; href: string; pic: string | null; note: string }[]; rankings: { label: string; href: string }[]; helpers: { who: string; n: number }[] };
const PAGE = 20;
const AV = ["#fef3c7", "#fce7f3", "#dbeafe", "#e0f2fe", "#dcfce7", "#ede9fe", "#ffe4c7", "#ccfbf1"];
export const avOf = (n: string) => AV[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % AV.length]!;
/** The mock's initials: two words give their first letters (Rob Castillo: RC), one word its first two (Mira: MI). */
export const ini = (n: string) => { const w = n.replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/).filter(Boolean);
  return ((w.length > 1 ? w[0]![0]! + w[1]![0]! : (w[0] ?? n).slice(0, 2)) || "?").toUpperCase(); };
const Av = ({ n }: { n: string }) => <span className="av" style={{ background: avOf(n) }}>{ini(n)}</span>;
/** The compose box's type buttons (the mock's renderForm: no Deal there). */
const FORM_TYPES: ForumKind[] = ["question", "review", "tip", "bag", "discussion"];
const FORM_WORD: Record<ForumKind, string> = { question: "Question", review: "Review", tip: "Tip", bag: "My bag", deal: "Deal", discussion: "Discussion" };

export function CommunityHub({ posts, paddles, side }: { posts: HubPost[]; paddles: HubPaddle[]; side: HubSide }) {
  const me = useAccount(), token = useRef(""), [mine, setMine] = useState<HubPost[]>([]);
  const [tab, setTab] = useState<"latest" | "un">("latest"), [fl, setFl] = useState<ForumKind | "">(""), [q, setQ] = useState(""), [page, setPage] = useState(1);
  const [open, setOpen] = useState(false), [text, setText] = useState(""), [type, setType] = useState<ForumKind>("question"), [pad, setPad] = useState<HubPaddle | null>(null);
  const [find, setFind] = useState(""), [hi, setHi] = useState(0), [name, setName] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  // "See all <paddle> posts" from a paddle page arrives with ?q=<paddle>.
  // A post page's crumb arrives with ?type=<kind>.
  useEffect(() => { const u = new URLSearchParams(location.search), w = u.get("q"), t = u.get("type") as ForumKind | null; if (w) setQ(w); if (t && t in KIND) setFl(t); }, []);
  useEffect(() => { fetch("/api/comments?page=forum%3Ageneral&token=1", { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, []);
  const all = useMemo(() => [...mine, ...posts], [mine, posts]);
  const unanswered = (p: HubPost) => p.kind === "question" && p.replies === 0;
  const un = all.filter(unanswered).length;
  const shown = useMemo(() => { const w = q.trim().toLowerCase();
    return all.filter(p => (!fl || p.kind === fl) && (tab !== "un" || unanswered(p)) && (!w || `${p.title} ${p.paddle?.name ?? ""}`.toLowerCase().includes(w))); }, [all, fl, tab, q]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)), cur = Math.min(page, pages);
  const go = (n: number) => { setPage(n); document.getElementById("hub-list")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const hits = useMemo(() => { const w = find.trim().toLowerCase(); return w ? paddles.filter(p => p.name.toLowerCase().includes(w)).slice(0, 6) : []; }, [find, paddles]);
  const post = async () => {
    const t = text.trim(); if (busy) return;
    if (t.length < 8) { setMsg("Write a bit more first."); document.getElementById("cin")?.focus(); return; }
    if (!me && !name.trim()) { setMsg("Add your name so players know who's posting."); return; }
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/comments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page: pad ? `racket:${pad.id}` : "forum:general",
        alias: me?.name ?? name.trim(), body: t, postType: type, playsIt: type === "review" && !!pad, formToken: token.current, website: "" }) });
      const b = await r.json().catch(() => ({})) as { status?: string; error?: string };
      if (r.status === 201 && b.status === "approved") {
        setMine(m => [{ slug: "", kind: type, title: t.length > 120 ? `${t.slice(0, 118)}…` : t, who: me?.name ?? name.trim(), ago: "just now", playsIt: type === "review" && !!pad,
          paddle: pad ? { name: pad.name, pic: pad.pic, href: pad.href } : null, first: null, replies: 0 }, ...m]);
        setText(""); setPad(null); setOpen(false); setTab("latest"); setFl(""); setMsg("Posted to the community.");
      } else setMsg(r.ok ? "Thanks! Your post shows once it's checked." : b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); }
  };
  const pick = (p: HubPaddle) => { setPad(p); setFind(""); };
  const row = (p: HubPost, i: number) => { const ty = KIND[p.kind], href = p.slug ? `/forum/${p.slug}` : undefined;
    return <div key={p.slug || `new-${i}`} className="q" hidden={i < (cur - 1) * PAGE || i >= cur * PAGE}><Av n={p.who}/><div>
      <div className="h"><span className="tq" style={{ color: ty.fg, background: ty.bg }}>{ty.tag}</span><b><a className="who" href={memberHref(p.who)}>{p.who}</a></b>{p.playsIt && <span className="own">Plays it</span>}<span>{p.ago}</span></div>
      {p.paddle && <a className="pchip" href={p.paddle.href}>{p.paddle.pic ? <img src={p.paddle.pic} alt="" loading="lazy"/> : "🏓"}{p.paddle.name}</a>}
      {href ? <a className="tt" href={href}>{p.title}</a> : <span className="tt">{p.title}</span>}
      {p.first && <div className="ans"><b>{`${p.first.who}${p.first.playsIt ? " (plays it)" : ""}:`}</b>{` ${p.first.body}`}</div>}</div>
      {unanswered(p) && href ? <a className="r ans1" href={`${href}#reply`}>Answer first ›</a>
        : <a className="r" href={href ?? "#"}><b>{p.replies}</b><small>{p.replies === 1 ? "reply" : "replies"}</small></a>}</div>; };
  return <div className="lvc"><main className="wrap">
    <div className="top"><h1>The pickleball <span className="hl">community</span></h1>
      <p>Reviews, tips and questions from players. Every post can be tagged with the paddle it’s about.</p></div>
    <div className="lay"><div>
      <div className={`compose${open || text || pad ? " open" : ""}`} id="compose">
        <div className="row1"><textarea id="cin" rows={1} placeholder="Share a review, a tip or a question…" aria-label="Your post" value={text} maxLength={2000}
          onChange={e => setText(e.target.value)} onFocus={() => setOpen(true)}/>
          <button type="button" className="btn n" disabled={busy} onClick={post}>{busy ? "…" : "Post"}</button></div>
        <div className="opt"><span>Type</span><span id="ptypes">{FORM_TYPES.map(k => <button key={k} type="button" className="chip" aria-pressed={type === k} onClick={() => setType(k)}>{FORM_WORD[k]}</button>)}</span>
          <span style={{ marginLeft: 8 }}>Paddle <small>(optional)</small></span>
          <span className="ptag" id="ptag">{pad ? <span className="tagged">{pad.pic ? <img src={pad.pic} alt="" style={{ height: 18 }}/> : "🏓"}{pad.name}<button type="button" aria-label="Remove paddle" onClick={() => setPad(null)}>×</button></span>
            : <><input id="pin" placeholder={`Search ${paddles.length}+ paddles…`} autoComplete="off" aria-label="Tag a paddle" value={find} onChange={e => { setFind(e.target.value); setHi(0); }}
                onKeyDown={e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (hits.length) setHi(h => (h + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length); }
                  else if (e.key === "Enter") { e.preventDefault(); if (hits[hi]) pick(hits[hi]!); } else if (e.key === "Escape") setFind(""); }}/>
              {find.trim() && <div className="sug" id="sug">{hits.length ? hits.map((p, i) => { const w = find.trim().toLowerCase(), k = p.name.toLowerCase().indexOf(w);
                return <button key={p.id} type="button" className={i === hi ? "on" : undefined} onMouseDown={e => e.preventDefault()} onClick={() => pick(p)}>
                  {p.pic ? <img src={p.pic} alt=""/> : <span style={{ width: 16, textAlign: "center" }}>🏓</span>}<span>{p.name.slice(0, k)}<mark>{p.name.slice(k, k + w.length)}</mark>{p.name.slice(k + w.length)}</span></button>; })
                : <div className="none">No paddle found. Post without one, or <a href="/contact">suggest it</a>.</div>}</div>}</>}</span>
          {!me && <input className="nm" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={40}/>}</div>
        {msg && <p className="cmsg" role="status">{msg}</p>}
      </div>
      <section className="panel" id="hub-list">
        <div className="bar2"><div className="tabs" role="tablist" id="tabs">
          <button type="button" role="tab" aria-selected={tab === "latest"} onClick={() => { setTab("latest"); setPage(1); }}>Latest</button>
          <button type="button" role="tab" aria-selected={tab === "un"} onClick={() => { setTab("un"); setPage(1); }}>Unanswered {un > 0 && <em>{un}</em>}</button></div>
          <input className="fs" id="fs" type="search" placeholder="Search posts…" aria-label="Search posts" value={q} onChange={e => { setQ(e.target.value); setPage(1); }}/></div>
        <div className="flairs" id="flairs"><button type="button" className="chip" aria-pressed={!fl} onClick={() => { setFl(""); setPage(1); }}>All posts</button>
          {KIND_ORDER.map(k => <button key={k} type="button" className="chip" aria-pressed={fl === k} onClick={() => { setFl(k); setPage(1); }}>{KIND[k].chip}</button>)}</div>
        <div id="list">{shown.length ? shown.map(row) : <div className="empty">{all.length ? "No posts match." : "Nothing here yet."} <a href="#compose" onClick={e => { e.preventDefault(); document.getElementById("cin")?.focus(); }}>Start a post ›</a></div>}</div>
        {pages > 1 && <nav className="pg" id="pg" aria-label="Pages">{Array.from({ length: pages }, (_, k) => k + 1).filter(n => n <= 3 || n === pages || Math.abs(n - cur) <= 1).map((n, k, a) =>
          <span key={n} style={{ display: "contents" }}>{k > 0 && n - a[k - 1]! > 1 && <span className="gap">…</span>}{n === cur ? <span className="on">{n}</span> : <a href={`#p${n}`} onClick={e => { e.preventDefault(); go(n); }}>{n}</a>}</span>)}
          {cur < pages && <a href={`#p${cur + 1}`} onClick={e => { e.preventDefault(); go(cur + 1); }}>Next ›</a>}</nav>}
      </section>
    </div>
    <aside>
      {side.talked.length > 0 && <div className="panel"><h3>Most talked-about paddles</h3><div id="dp">{side.talked.map(d => <a key={d.href} className="dp" href={d.href}>
        {d.pic ? <img src={d.pic} alt=""/> : <span/>}<span>{d.name}</span><em>{d.note}</em></a>)}</div></div>}
      {side.rankings.length > 0 && <div className="panel navy"><h3>Rankings</h3>{side.rankings.map(r => <a key={r.href} href={r.href}><span className="p">{r.label}</span>→</a>)}</div>}
      {side.helpers.length > 0 && <div className="panel"><h3>Helpful this week</h3><div id="helpers">{side.helpers.map(h => <div key={h.who} className="who2"><Av n={h.who}/>
        <span className="t"><b><a className="who" href={memberHref(h.who)}>{h.who}</a></b><br/><small>{`Answered ${h.n} ${h.n === 1 ? "question" : "questions"}`}</small></span></div>)}</div></div>}
      <div className="panel rules"><h3>House rules</h3><ul><li>Say your level and what you play</li><li>Tag the paddle you’re talking about</li><li>No brand reps posting as players</li><li>Be kind to beginners</li></ul></div>
    </aside></div>
  </main></div>;
}
