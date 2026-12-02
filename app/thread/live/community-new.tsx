"use client";
// PickleballRecs community: start a post (owner 2026-12-02: "community posting needs a title and body"). In the live design,
// with the hub's own building blocks (community-hub.css, .lvc: panel, chips, the paddle search). Guests can post under a name
// (owner 2026-12-02: no sign-in for now, to build a base), like comments; a signed-in member posts under their member name.
// Saves through /api/forum (db/forum-posts.ts: auto-checked, a clean post is live at once) and opens the new post.
import { useEffect, useMemo, useRef, useState } from "react";
import { FORUM_BODY, FORUM_PADDLES_MAX, FORUM_TITLE, KIND, type ForumKind } from "../../../lib/thread/forum";
import { NAME_MAX, NAME_MIN } from "../../../lib/thread/display-name";
import { useAccountState, signInHref } from "./use-account";
import { savedName, saveName } from "./name";

export type NewPaddle = { id: string; slug: string; name: string; pic: string | null };
const TYPES: ForumKind[] = ["question", "review", "tip", "bag", "discussion"];
const WORD: Record<ForumKind, string> = { question: "Question", review: "Review", tip: "Tip", bag: "My bag", deal: "Deal", discussion: "Discussion" };
const HINT: Record<ForumKind, string> = { question: "e.g. First paddle for a 3.0 under $150?", review: "e.g. Coral Pro after three months: soft hands, some dead spots",
  tip: "e.g. Lead tape at 3 and 9 fixed the twist", bag: "e.g. My bag after a year of trying everything", deal: "", discussion: "e.g. Is thermoformed worth it for a 3.5?" };

export function CommunityNew({ paddles }: { paddles: NewPaddle[] }) {
  const me = useAccountState(), token = useRef("");
  const [kind, setKind] = useState<ForumKind>("question"), [title, setTitle] = useState(""), [body, setBody] = useState("");
  const [tags, setTags] = useState<NewPaddle[]>([]), [find, setFind] = useState(""), [hi, setHi] = useState(0), [listOpen, setListOpen] = useState(false);
  // ?paddle=<id or slug> (from a paddle page), ?t= a title, ?type= a type: the proxy drops the query on the server.
  useEffect(() => { const u = new URLSearchParams(location.search), w = u.get("paddle"), t = u.get("t"), k = u.get("type") as ForumKind | null;
    const p = w ? paddles.find(x => x.id === w || x.slug === w) : undefined; if (p) setTags([p]); if (t) setTitle(t.slice(0, FORUM_TITLE.max)); if (k && k in KIND) setKind(k); }, [paddles]);
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [signIn, setSignIn] = useState("/account"), [name, setName] = useState("");
  const out = me === null;
  useEffect(() => { setName(savedName()); setSignIn(signInHref()); fetch("/api/forum?token=1", { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, []);
  const hits = useMemo(() => { const w = find.trim().toLowerCase(); return w ? paddles.filter(p => p.name.toLowerCase().includes(w) && !tags.some(t => t.id === p.id)).slice(0, 6) : []; }, [find, paddles, tags]);
  // A click anywhere outside the paddle box closes its list (with onBlur and Escape; the typed text stays).
  useEffect(() => { if (!listOpen) return; const off = (e: MouseEvent) => { if (!(e.target as Element | null)?.closest?.(".ptag")) setListOpen(false); };
    document.addEventListener("mousedown", off); return () => document.removeEventListener("mousedown", off); }, [listOpen]);
  const pick = (p: NewPaddle) => { if (tags.length < FORUM_PADDLES_MAX) setTags(t => [...t, p]); setFind(""); setListOpen(false); };
  const send = async () => {
    if (busy) return;
    if (out && name.trim().length < NAME_MIN) { setMsg("Add your name, so players know who they’re talking to."); document.getElementById("nn")?.focus(); return; }
    if (title.trim().length < FORUM_TITLE.min) { setMsg(`Give it a title of ${FORUM_TITLE.min} characters or more.`); document.getElementById("nt")?.focus(); return; }
    if (body.trim().length < FORUM_BODY.min) { setMsg(`Add a bit more detail (${FORUM_BODY.min} characters or more).`); document.getElementById("nb")?.focus(); return; }
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/forum", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim(), kind, rackets: tags.map(t => t.id), formToken: token.current, website: "", ...(out ? { name: name.trim() } : {}) }) });
      const b = await r.json().catch(() => ({})) as { status?: string; slug?: string; error?: string };
      if (r.ok && out) saveName(name);
      if (r.ok && b.status === "live" && b.slug) { location.href = `/forum/${b.slug}`; return; }
      setMsg(r.ok ? "Thanks! Your post shows once it's checked." : b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); }
  };
  return <div className="lvc"><main className="wrap">
    <div className="crumbs" style={{ fontSize: 13, color: "var(--muted)", padding: "16px 0 0" }}><a href="/forum" style={{ color: "var(--muted)" }}>Community</a> › New post</div>
    <div className="top"><h1>Start a <span className="hl">post</span></h1><p>Ask a question, share a tip, review your paddle or show your bag. Tag the paddles you’re talking about.</p></div>
    <div className="lay"><div>
      <section className="panel npost">
        <fieldset disabled={me === "checking"}>
          {out && <label className="row col" htmlFor="nn"><span className="lb">Your name</span>
            <input id="nn" className="in" value={name} onChange={e => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Name or nickname" autoComplete="nickname"/>
            <small>No account needed. Have one? <a href={signIn}>Sign in</a> to post under your member name.</small></label>}
          <div className="row"><span className="lb">Type</span><span className="chips">{TYPES.map(k => <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{WORD[k]}</button>)}</span></div>
          <label className="row col" htmlFor="nt"><span className="lb">Title</span>
            <input id="nt" className="in" value={title} onChange={e => setTitle(e.target.value)} maxLength={FORUM_TITLE.max} placeholder={HINT[kind]}/>
            <small>{`${title.trim().length}/${FORUM_TITLE.max}`}</small></label>
          <label className="row col" htmlFor="nb"><span className="lb">Your post</span>
            <textarea id="nb" className="in" rows={8} value={body} onChange={e => setBody(e.target.value)} maxLength={FORUM_BODY.max}
              placeholder="Say your level and what you play, then the details: what you tried, what you noticed, what you want to know."/></label>
          <div className="row"><span className="lb">Paddles <small>(optional, up to {FORUM_PADDLES_MAX})</small></span>
            <span className="ptag">{tags.map(t => <span key={t.id} className="tagged">{t.pic ? <img src={t.pic} alt="" style={{ height: 18 }}/> : "🏓"}{t.name}
              <button type="button" aria-label={`Remove ${t.name}`} onClick={() => setTags(x => x.filter(y => y.id !== t.id))}>×</button></span>)}
              {tags.length < FORUM_PADDLES_MAX && <><input id="pin" placeholder={`Search ${paddles.length}+ paddles…`} autoComplete="off" aria-label="Tag a paddle" value={find} onChange={e => { setFind(e.target.value); setHi(0); setListOpen(true); }}
                onFocus={() => setListOpen(true)} onBlur={() => setListOpen(false)}
                onKeyDown={e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (hits.length) setHi(h => (h + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length); }
                  else if (e.key === "Enter") { e.preventDefault(); if (hits[hi]) pick(hits[hi]!); } else if (e.key === "Escape") setListOpen(false); }}/>
                {/* The list closes when the box loses focus (a click elsewhere, Tab) or on Escape; the typed text stays. Its
                    buttons take the click before the box blurs (onMouseDown preventDefault). */}
                {listOpen && find.trim() && <div className="sug" id="sug">{hits.length ? hits.map((p, i) => { const w = find.trim().toLowerCase(), k = p.name.toLowerCase().indexOf(w);
                  return <button key={p.id} type="button" className={i === hi ? "on" : undefined} onMouseDown={e => e.preventDefault()} onClick={() => pick(p)}>
                    {p.pic ? <img src={p.pic} alt=""/> : <span style={{ width: 16, textAlign: "center" }}>🏓</span>}<span>{p.name.slice(0, k)}<mark>{p.name.slice(k, k + w.length)}</mark>{p.name.slice(k + w.length)}</span></button>; })
                  : <div className="none">No paddle found. Post without one, or <a href="/contact">suggest it</a>.</div>}</div>}</>}</span></div>
          <div className="row end">{msg && <span className="cmsg" role="status">{msg}</span>}<button type="button" className="btn n" disabled={busy} onClick={send}>{busy ? "Posting…" : "Post"}</button></div>
        </fieldset>
      </section>
    </div>
    <aside><div className="panel rules"><h3>House rules</h3><ul><li>Say your level and what you play</li><li>Tag the paddle you’re talking about</li><li>No brand reps posting as players</li><li>Be kind to beginners</li></ul></div>
      <div className="panel"><h3>Good posts</h3><ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.55 }}><li>A clear title people can answer</li><li>Your level and the paddle you play now</li><li>What you tried and what happened</li></ul></div></aside></div>
  </main></div>;
}
