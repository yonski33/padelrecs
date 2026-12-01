"use client";
// PickleballRecs community thread (owner mock "Question thread page", 2026-12-01): the mock's markup and class names (tlay,
// crumb, q, ph/pw, mentions, rh, posts/post, pa, compose, cright boxes) and its own stylesheet (pop-ft.css, scoped to .pkt).
// The thread is a paddle-page post or a written review (forum-data.ts); a reply posts through the live comments route, so
// it shows on the paddle page too. Members post under their name; guests type one. Real counts only.
import { useEffect, useRef, useState } from "react";
import { KIND, type ForumKind } from "../../../lib/thread/forum";
import { th } from "../../../lib/thread/look";
import { useAccount, signInHref } from "./use-account";

export type TView = { page: string; parentId: string | null; kind: ForumKind; title: string; body: string; who: string; level: string | null; ago: string;
  /** A paddle's pinned reviews thread (owner 2026-12-01): its posts are the written reviews, each with its take. */ pinned?: boolean; addReview?: string | null;
  stance: string | null; rackets: { name: string; href: string; pic: string | null; band: string; line: string }[];
  replies: { id: string; who: string; level: string | null; ago: string; body: string; stance?: string | null }[]; similar: { slug: string; title: string; replies: number }[] };
const CAV = ["#ccfbf1", "#fce7f3", "#fde68a", "#e0f2fe", "#ede9fe", "#dcfce7", "#ffedd5", "#fee2e2"];
const cavOf = (n: string) => CAV[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % CAV.length]!;
const pop = (h: string) => `${th(h)}?view=pop`;
const Cav = ({ n }: { n: string }) => <span className="cav" style={{ width: 36, height: 36, background: cavOf(n), fontSize: 15 }}>{(n.trim()[0] ?? "?").toUpperCase()}</span>;
const paras = (t: string) => t.split(/\n{2,}|\r?\n/).map(s => s.trim()).filter(Boolean);

export function ForumThreadView({ d }: { d: TView }) {
  const me = useAccount(), token = useRef(""), [text, setText] = useState(""), [name, setName] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<TView["replies"]>([]);
  useEffect(() => { fetch(`/api/comments?page=${encodeURIComponent(d.page)}&token=1`, { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, [d.page]);
  const all = [...d.replies, ...mine];
  const send = async () => { if (busy || text.trim().length < 2) return; setBusy(true); setMsg("");
    try { const r = await fetch("/api/comments", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ page: d.page, parentId: d.parentId, alias: me?.name ?? name.trim(), body: text.trim(), formToken: token.current, website: "" }) });
      const b = await r.json().catch(() => ({})) as { status?: string; error?: string };
      if (r.status === 201 && b.status === "approved") { setMine(m => [...m, { id: `new-${m.length}`, who: me?.name ?? name.trim(), level: me?.level ?? null, ago: "just now", body: text.trim() }]); setText(""); }
      else if (r.ok) { setText(""); setMsg("Thanks! Your reply shows once it's checked."); }
      else setMsg(b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); } };
  const quote = (who: string) => { setText(t => `@${who.replace(/\s+/g, "")} ${t}`); document.getElementById("ansT")?.focus(); };
  const share = (id?: string) => { const u = `${location.origin}${location.pathname}${location.search}${id ? `#${id}` : ""}`; navigator.clipboard?.writeText(u).catch(() => {}); };
  return <div className="pkt"><div className="tlay">
    <div id="ccenter">
      <nav className="crumb"><a href={pop("/forum")}>Community</a> › {KIND[d.kind].label}</nav>
      <article className="q"><div className="qfl"><span className="ty" style={{ background: KIND[d.kind].bg, color: KIND[d.kind].fg }}>{KIND[d.kind].label}</span>
        {d.pinned && <span className="tagp">📌 Pinned</span>}{d.stance && <span className="tagp">{d.stance}</span>}</div>
        <h1>{d.title}</h1>
        {!d.pinned && <div className="ph"><Cav n={d.who}/><div className="pw"><b>{d.who}</b>{d.level && <span className="lvl">{d.level}</span>}<small>{`${d.kind === "question" ? "Asked" : "Posted"} ${d.ago}`}</small></div></div>}
        {paras(d.body).map((p, i) => <p key={i}>{p}</p>)}
        {d.addReview && <p><a className="cpost" href={d.addReview} onClick={e => { const t = document.getElementById("ansT"); if (!t) return; e.preventDefault(); t.scrollIntoView({ behavior: "smooth", block: "center" }); t.focus({ preventScroll: true }); }} style={{ display: "inline-block", textDecoration: "none" }}>+ Add your review</a></p>}
        {d.rackets.length > 0 && <div className="mentions">Paddles mentioned: {d.rackets.map((p, k) => <span key={p.href}>{k > 0 && ", "}<a className="plk" href={pop(p.href)}>{p.name}</a></span>)}</div>}
      </article>
      <div className="rh"><h2>{d.pinned ? `${all.length} ${all.length === 1 ? "post" : "posts"}` : `${all.length} ${all.length === 1 ? "reply" : "replies"}`}</h2>{all.length > 1 && <span>Oldest first</span>}</div>
      {all.length > 0 && <div className="posts">{all.map((r, i) => <article key={r.id} className="post" id={`a${i + 1}`}>
        <div className="ph"><Cav n={r.who}/><div className="pw"><b>{r.who}</b>{r.level && <span className="lvl">{r.level}</span>}{r.stance && <span className={`rstance ${r.stance === "loved it" ? "g" : r.stance === "mixed" ? "m" : "r"}`}>{r.stance[0]!.toUpperCase() + r.stance.slice(1)}</span>}</div><span className="tm">{`${r.ago} · #${i + 1}`}</span></div>
        {paras(r.body).map((p, k) => <p key={k}>{p}</p>)}
        <div className="pa"><button type="button" onClick={() => quote(r.who)}>Quote</button><button type="button" onClick={() => share(`a${i + 1}`)}>Share</button>
          <a href={pop("/contact")}>Report</a></div></article>)}</div>}
      <section className="compose" id="compose"><h2>{d.pinned ? "Add your review" : "Reply"}</h2>
        {!me && <input className="cname" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={40}/>}
        <textarea id="ansT" rows={5} placeholder={d.pinned ? "How does it play for you? A line or two is plenty." : "Write a reply…"} value={text} onChange={e => setText(e.target.value)}/>
        <div className="cf"><small>{me ? `Posting as ${me.name}. ` : <><a href={signInHref("#compose")}>Sign in</a>{" to post under your reserved name. "}</>}Be kind and specific. Mention the paddle you play.</small>
          <button type="button" className="cpost" disabled={busy} onClick={send}>{busy ? "Posting…" : d.pinned ? "Post review" : "Post reply"}</button></div>
        {msg && <p className="cmsg" role="status">{msg}</p>}</section>
    </div>
    <aside id="cright" aria-label="Thread sidebar">
      {d.rackets.length > 0 && <div className="box"><b className="h">Paddles in this thread</b>{d.rackets.map(p => <a key={p.href} className="mp" href={pop(p.href)}>
        <span className="pt" style={{ background: p.band }}>{p.pic ? <img src={p.pic} alt="" loading="lazy"/> : null}</span><span><strong>{p.name}</strong><small>{p.line}</small></span><span className="ar">›</span></a>)}</div>}
      {d.similar.length > 0 && <div className="box"><b className="h">Similar posts</b>{d.similar.map(s => <a key={s.slug} className="sq" href={pop(`/forum/${s.slug}`)}><span>{s.title}</span><em>{`${s.replies} ${s.replies === 1 ? "reply" : "replies"}`}</em></a>)}</div>}
      <a className="newq" href={pop("/forum/new")}>+ New post</a>
    </aside>
  </div></div>;
}
