"use client";
// "From the community" on the pop paddle page (owner mock "Paddle page + community hybrid", 2026-12-01): the mock's markup and
// class names (fsec, fask/fowners/faf, ftabs, flist/frow, fall) and its own rules (pop-pdf.css). Real numbers only: the
// mock's "142 owners" becomes the players who voted on the paddle (the site doesn't know who owns one), and there is no
// "owns it" tag. Ask posts a question on the paddle page (the live comments route), so it becomes a forum thread too.
import { useEffect, useRef, useState } from "react";
import { KIND, type ForumKind } from "../../../lib/thread/forum";
import { th } from "../../../lib/thread/look";
import { useAccount } from "./use-account";

export type BlockRow = { slug: string; kind: ForumKind; title: string; who: string; ago: string; replies: number; stance: string | null; pinned?: boolean; pic?: string | null };
/** A one-off paddle-page remark with no replies (owner 2026-12-02): shown here as a note, not a forum thread. */
export type BlockNote = { id: string; who: string; ago: string; body: string };
const CAV = ["#bbf7d0", "#ede9fe", "#ccfbf1", "#ffe4c7", "#fef3c7", "#dbeafe", "#e0f2fe", "#fce7f3"];
const cavOf = (n: string) => CAV[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % CAV.length]!;
const pop = (h: string) => `${th(h)}?view=pop`;
const Cav = ({ n, size }: { n: string; size: number }) => <span className="fcav" style={{ width: size, height: size, background: cavOf(n), fontSize: Math.round(size * .42) }}>{(n.trim()[0] ?? "?").toUpperCase()}</span>;
const SHOW = 6;

export function ForumBlock({ racketId, short, voters, rows, notes = [] }: { racketId: string; short: string; voters: number; rows: BlockRow[]; notes?: BlockNote[] }) {
  const me = useAccount(), token = useRef(""), [tab, setTab] = useState<"all" | "q" | "r">("all"), [q, setQ] = useState(""), [name, setName] = useState("");
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [mine, setMine] = useState<BlockRow[]>([]), page = `racket:${racketId}`;
  useEffect(() => { fetch(`/api/comments?page=${encodeURIComponent(page)}&token=1`, { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, [page]);
  const all = [...mine, ...rows], shown = all.filter(r => tab === "all" || (tab === "q" ? r.kind === "question" : r.kind === "review"));
  const faces = [...new Set(all.filter(r => !r.pinned).map(r => r.who))].slice(0, 5);
  const ask = async () => { const text = q.trim(); if (busy || text.length < 8) { setMsg(text ? "Add a few more words." : ""); return; }
    if (!me && !name.trim()) { setMsg("Add your name so players know who's asking."); return; }
    setBusy(true); setMsg("");
    try { const r = await fetch("/api/comments", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ page, alias: me?.name ?? name.trim(), body: text, postType: "question", formToken: token.current, website: "" }) });
      const b = await r.json().catch(() => ({})) as { status?: string; error?: string };
      if (r.status === 201 && b.status === "approved") { setMine(m => [{ slug: "", kind: "question", title: text.length > 90 ? `${text.slice(0, 88)}…` : text, who: me?.name ?? name.trim(), ago: "just now", replies: 0, stance: null }, ...m]); setQ(""); setMsg("Posted. Owners can answer now."); }
      else setMsg(r.ok ? "Thanks! Your question shows once it's checked." : b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); } };
  return <div className="sec fsec" id="talk">
    <h2>From the community <small>{`${all.length} ${all.length === 1 ? "thread" : "threads"}${voters ? ` · ${voters} players voted on this paddle` : ""}`}</small></h2>
    <div className="fask">
      <div className="fowners">{faces.map(f => <Cav key={f} n={f} size={26}/>)}<span>{voters ? <><b>{`${voters} players`}</b> voted on it. Ask them anything.</> : <>Be the first to ask about it.</>}</span></div>
      <div className="faf"><input id="fq" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === "Enter") ask(); }} placeholder={`Ask ${short} players… e.g. “Is it good for a 3.0?”`} aria-label="Your question" maxLength={600}/>
        <button type="button" className="fpost" disabled={busy} onClick={ask}>{busy ? "…" : "Ask"}</button></div>
      {!me && q.trim().length > 0 && <input className="fname" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={40}/>}
      {msg && <p className="fmsg" role="status">{msg}</p>}
    </div>
    {all.length > 0 && <div className="ftabs">{([["all", "All"], ["q", "Questions"], ["r", "Player reviews"]] as const).map(([k, l]) =>
      <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>}
    <div className="flist">{shown.slice(0, SHOW).map((r, i) => { const inner = <>{r.pinned && r.pic ? <span className="fcav pthumb" style={{ width: 34, height: 34 }}><img src={r.pic} alt="" loading="lazy"/></span> : <Cav n={r.who} size={34}/>}
      <span className="ftt"><strong className="ftl">{r.title}</strong><small><span className="fty" style={{ background: KIND[r.kind].bg, color: KIND[r.kind].fg }}>{KIND[r.kind].label}</span>
        {r.stance && <span className="fvd">{r.stance[0]!.toUpperCase() + r.stance.slice(1)}</span>}{r.pinned ? `📌 Pinned · latest ${r.ago}` : `${r.who} · ${r.ago}`}</small></span>
      <span className="frn"><b>{r.replies}</b>{r.pinned ? (r.replies === 1 ? "review" : "reviews") : r.replies === 1 ? "reply" : "replies"}</span><span className="far" aria-hidden="true">›</span></>;
      return r.slug ? <a key={r.slug} className="frow" href={pop(`/forum/${r.slug}`)}>{inner}</a> : <div key={`new-${i}`} className="frow">{inner}</div>; })}
      {!shown.length && all.length > 0 && <p className="fmsg">Nothing here yet.</p>}</div>
    {notes.length > 0 && <div className="fnotes"><b className="fnh">Player notes</b>{notes.map(n => <div key={n.id} className="fnote"><Cav n={n.who} size={26}/>
      <span><small><b>{n.who}</b>{` · ${n.ago}`}</small><span>{n.body}</span></span></div>)}</div>}
    {all.length > 0 && <a className="fall" href={`${pop("/forum")}&q=${encodeURIComponent(short)}`}>{`See all ${all.length} ${short} ${all.length === 1 ? "thread" : "threads"} in the community ›`}</a>}
  </div>;
}
