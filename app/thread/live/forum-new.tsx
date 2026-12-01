"use client";
// PickleballRecs community: the new-post form (no mock of its own; built from the thread mock's parts: crumb, q card, type
// pills, compose box, so it reads as the same page family; pop-ft.css). Members only: a guest gets the sign-in link.
// Saves through /api/forum (auto-checked: live at once unless flagged).
import { useEffect, useMemo, useRef, useState } from "react";
import { KIND, POST_KINDS, FORUM_TITLE, FORUM_BODY, FORUM_PADDLES_MAX, type ForumKind } from "../../../lib/thread/forum";
import { th } from "../../../lib/thread/look";
import { useAccountState, signInHref } from "./use-account";

const pop = (h: string) => `${th(h)}?view=pop`;
export function ForumNew({ paddles }: { paddles: { id: string; name: string }[] }) {
  const me = useAccountState(), token = useRef(""), [kind, setKind] = useState<ForumKind>("question"), [title, setTitle] = useState(""), [body, setBody] = useState("");
  const [tags, setTags] = useState<string[]>([]), [q, setQ] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  // From the home's "Ask a question…" box: ?t=<text> starts the title.
  useEffect(() => { const t = new URLSearchParams(location.search).get("t"); if (t) setTitle(t.slice(0, FORUM_TITLE.max)); }, []);
  useEffect(() => { fetch("/api/forum?token=1", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, []);
  const hits = useMemo(() => { const w = q.trim().toLowerCase(); return w.length < 2 ? [] : paddles.filter(p => p.name.toLowerCase().includes(w) && !tags.includes(p.id)).slice(0, 6); }, [q, paddles, tags]);
  const name = (id: string) => paddles.find(p => p.id === id)?.name ?? id;
  const send = async () => { if (busy) return; setBusy(true); setMsg("");
    try { const r = await fetch("/api/forum", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, body, kind, rackets: tags, formToken: token.current, website: "" }) });
      const b = await r.json().catch(() => ({})) as { status?: string; slug?: string; error?: string };
      if (b.status === "live" && b.slug) { location.href = pop(`/forum/${b.slug}`); return; }
      setMsg(r.ok ? "Thanks! Your post shows once it's checked." : b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); } };
  return <div className="pkt"><div className="tlay"><div id="ccenter">
    <nav className="crumb"><a href={pop("/forum")}>Community</a> › New post</nav>
    {me === "checking" ? <article className="q"><p>Loading…</p></article> : !me ? <article className="q"><h1>Sign in to post</h1>
      <p>Posting needs a free account, so players know who they are talking to. Replies work without one.</p>
      <p><a className="cpost" href={signInHref()} style={{ display: "inline-block", textDecoration: "none" }}>Sign in or join ›</a></p></article> :
    <section className="compose" id="compose"><h2>New post</h2>
      <div className="qfl" role="radiogroup" aria-label="Post type">{POST_KINDS.map(k => <button key={k} type="button" role="radio" aria-checked={kind === k} className="ty kindb"
        onClick={() => setKind(k)} style={{ background: kind === k ? KIND[k].fg : KIND[k].bg, color: kind === k ? "#fff" : KIND[k].fg }}>{KIND[k].label}</button>)}</div>
      <input className="ftitle" value={title} onChange={e => setTitle(e.target.value)} maxLength={FORUM_TITLE.max} placeholder={kind === "question" ? "Your question, in one line" : "A title"} aria-label="Title"/>
      <textarea id="ansT" rows={7} value={body} onChange={e => setBody(e.target.value)} maxLength={FORUM_BODY.max}
        placeholder={kind === "question" ? "Your level, what you play now and what you want from a paddle…" : "Write your post…"} aria-label="Post"/>
      <div className="fpad"><b>Paddles</b> <small>{`up to ${FORUM_PADDLES_MAX}`}</small>
        <div className="fpadl">{tags.map(id => <button key={id} type="button" className="tagp" onClick={() => setTags(t => t.filter(x => x !== id))}>{`${name(id)} ×`}</button>)}
          {tags.length < FORUM_PADDLES_MAX && <input value={q} onChange={e => setQ(e.target.value)} placeholder="Add a paddle…" aria-label="Add a paddle"/>}</div>
        {hits.length > 0 && <div className="fhits">{hits.map(p => <button key={p.id} type="button" onClick={() => { setTags(t => [...t, p.id]); setQ(""); }}>{p.name}</button>)}</div>}</div>
      <div className="cf"><small>{`Posting as ${me.name}. Say your level and tag the paddles you mention.`}</small>
        <button type="button" className="cpost" disabled={busy} onClick={send}>{busy ? "Posting…" : "Post"}</button></div>
      {msg && <p className="cmsg" role="status">{msg}</p>}</section>}
  </div></div></div>;
}
