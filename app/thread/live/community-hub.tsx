"use client";
// PickleballRecs community feed (/forum) in the refreshed look (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02, prototype/index.html): hero, a quick composer (name, title, optional body, optional flair, one paddle), flair
// filters, newest first, no votes or sort tabs. Rows are the real community posts (forum-data.ts), all in the HTML; filters
// and "Load more posts" are client-side. Posts save through /api/forum (auto-checked, a clean post is live at once).
import { useEffect, useMemo, useRef, useState } from "react";
import { KIND, memberHref, FORUM_TITLE, FORUM_BODY, type ForumKind } from "../../../lib/thread/forum";
import { NAME_MAX, NAME_MIN } from "../../../lib/thread/display-name";
import { useAccountState, signInHref } from "./use-account";
import { savedName, saveName } from "./name";
import { Av, Flair, FLAIR, FLAIR_FILTER, FLAIR_PICK, PaddleTags, Rules, copyLink, plural, useToast, type TagPaddle } from "./community-ui";
import { useOwner } from "./community-mod";
export { avOf, ini } from "./community-ui";

export type HubPost = { slug: string; flair: ForumKind | null; title: string; excerpt: string; who: string; ago: string; playsIt: boolean;
  paddle: { name: string; pic: string | null; href: string } | null; replies: number };
export type HubPaddle = { id: string; name: string; pic: string | null; href: string };
export type HubSide = { talked: { name: string; href: string; pic: string | null; note: string }[]; rankings: { label: string; href: string }[] };
const PAGE = 20;

export function CommunityHub({ posts, paddles, side }: { posts: HubPost[]; paddles: HubPaddle[]; side: HubSide }) {
  const [fl, setFl] = useState<ForumKind | "">(""), [q, setQ] = useState(""), [shownN, setShownN] = useState(PAGE), toast = useToast();
  const [mine, setMine] = useState<HubPost[]>([]), owner = useOwner();
  // "See all <paddle> posts" from a paddle page arrives with ?q=<paddle>, a post page's crumb with ?type=<kind>.
  useEffect(() => { const u = new URLSearchParams(location.search), w = u.get("q"), t = u.get("type") as ForumKind | null; if (w) setQ(w); if (t && t in KIND) setFl(t); }, []);
  const all = useMemo(() => [...mine, ...posts], [mine, posts]);
  const shown = useMemo(() => { const w = q.trim().toLowerCase();
    return all.filter(p => (!fl || p.flair === fl) && (!w || `${p.title} ${p.paddle?.name ?? ""}`.toLowerCase().includes(w))); }, [all, fl, q]);
  const row = (p: HubPost, i: number) => { const href = p.slug ? `/forum/${p.slug}` : undefined;
    return <article key={p.slug || `new-${i}`} className="post" hidden={i >= shownN}>
      <div className="meta"><Av n={p.who}/><b><a className="nm" href={memberHref(p.who)}>{p.who}</a></b>{p.playsIt && <span className="own">Plays it</span>}<span className="dot">{p.ago}</span></div>
      <h2>{href ? <a href={href}>{p.title}</a> : p.title}</h2>
      {(p.flair || p.paddle) && <div className="tags"><Flair k={p.flair}/>{p.paddle && <a className="pchip" href={p.paddle.href}>{p.paddle.pic ? <img src={p.paddle.pic} alt="" loading="lazy"/> : "🏓"}{p.paddle.name}</a>}</div>}
      {p.excerpt && <p className="ex">{p.excerpt}</p>}
      <div className="acts"><a className="act" href={href ? `${href}#replies` : "#"}>{`${p.replies ? plural(p.replies, "reply", "replies") : "Reply"}`}</a>
        {href && <button type="button" className="act" onClick={() => copyLink(href, toast.show)}>Share</button>}
        {owner && href && <a className="act mod" href={`${href}#mod`}>Moderate</a>}</div>
    </article>; };
  return <div className="cv"><div className="page">
    <section className="hero"><h1>The pickleball <span className="hl">community</span></h1>
      <p className="sub">Reviews, tips and questions from players. Tag the paddle you’re talking about so other owners can find it.</p></section>
    <main><div className="panel" id="hub-list">
      <Composer paddles={paddles} toast={toast.show} onPosted={p => { setMine(m => [p, ...m]); setFl(""); setQ(""); }}/>
      <div className="bar"><div className="flt" role="group" aria-label="Filter by flair">
        <button type="button" className="chip" aria-pressed={!fl} onClick={() => { setFl(""); setShownN(PAGE); }}>All</button>
        {FLAIR_FILTER.map(k => <button key={k} type="button" className="chip" aria-pressed={fl === k} onClick={() => { setFl(fl === k ? "" : k); setShownN(PAGE); }}>{FLAIR[k]}</button>)}</div></div>
      {q && <p className="meta" style={{ margin: "10px 0 0", fontSize: 13 }}>{`Posts about “${q}”`} · <button type="button" className="act" style={{ height: 22 }} onClick={() => setQ("")}>Show all</button></p>}
      <a className="pin" href={`/forum/new?type=discussion&t=${encodeURIComponent("Hi! New here")}`}><span style={{ fontSize: 18 }} aria-hidden="true">📌</span>
        <span><b>New here? Say hi and share what you play</b><small>Your level, your paddle, what you want to get better at</small></span></a>
      <div id="feed">{shown.length ? shown.map(row) : <div className="empty">{all.length ? "No posts here yet." : "Nothing here yet."} <a href="/forum/new" style={{ textDecoration: "underline" }}>Start a post</a></div>}</div>
      {shown.length > shownN && <div className="more"><button type="button" className="pill" onClick={() => setShownN(n => n + PAGE)}>Load more posts</button></div>}
    </div></main>
    <aside><div className="side">
      <div className="card"><h3>Got something to share?</h3><p>A quick review, a tip or a question. Tag the paddle so players who own it can find it.</p>
        <a className="pill br" href="/forum/new" style={{ width: "100%", justifyContent: "center" }}>＋ New post</a></div>
      {side.talked.length > 0 && <div className="card"><h3>Most talked-about paddles</h3>{side.talked.map(d => <a key={d.href} className="lnk" href={d.href}>
        {d.pic ? <img src={d.pic} alt="" loading="lazy"/> : <span className="ph0"/>}<span>{d.name}<br/><small>{d.note}</small></span></a>)}</div>}
      {side.rankings.length > 0 && <div className="card navy"><h3>Rankings</h3>{side.rankings.map(r => <a key={r.href} href={r.href}>{r.label} <span>→</span></a>)}</div>}
      <Rules/>
    </div></aside>
  </div>{toast.node}</div>;
}

/** The feed's quick composer: a pill that opens into the short form (owner handoff: one paddle here, up to 3 on /forum/new). */
function Composer({ paddles, toast, onPosted }: { paddles: TagPaddle[]; toast: (m: string) => void; onPosted: (p: HubPost) => void }) {
  const me = useAccountState(), out = me === null, token = useRef("");
  const [open, setOpen] = useState(false), [name, setName] = useState(""), [title, setTitle] = useState(""), [body, setBody] = useState("");
  const [kind, setKind] = useState<ForumKind | null>(null), [tags, setTags] = useState<TagPaddle[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const [signIn, setSignIn] = useState("/account");
  useEffect(() => { setName(savedName()); setSignIn(signInHref()); }, []);
  const start = () => { setOpen(true); if (!token.current) fetch("/api/forum?token=1", { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {});
    setTimeout(() => document.getElementById(out && !name ? "cn" : "ct")?.focus(), 0); };
  const reset = () => { setTitle(""); setBody(""); setKind(null); setTags([]); setMsg(""); setOpen(false); };
  const send = async () => {
    if (busy) return;
    if (out && name.trim().length < NAME_MIN) { document.getElementById("cn")?.focus(); toast("Add your name first"); return; }
    if (title.trim().length < FORUM_TITLE.min) { document.getElementById("ct")?.focus(); toast("Add a title first"); return; }
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/forum", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim(), kind, rackets: tags.map(t => t.id), formToken: token.current, website: "", ...(out ? { name: name.trim() } : {}) }) });
      const b = await r.json().catch(() => ({})) as { status?: string; slug?: string; error?: string };
      if (r.ok && out) saveName(name);
      if (r.ok && b.status === "live" && b.slug) {
        const p = tags[0] ? paddles.find(x => x.id === tags[0]!.id) as HubPaddle | undefined : undefined;
        onPosted({ slug: b.slug, flair: kind, title: title.trim(), excerpt: body.trim(), who: me && me !== "checking" ? me.name : name.trim(), ago: "just now", playsIt: false,
          paddle: p ? { name: p.name, pic: p.pic, href: p.href } : null, replies: 0 });
        reset(); toast("Posted"); return;
      }
      if (r.ok) { reset(); toast("Thanks! Your post shows once it's checked."); return; }
      setMsg(b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); }
  };
  if (!open) return <label className="composer"><Av n="?" md/><input placeholder="Share a review, a tip or a question…" aria-label="Start a post" onFocus={start} readOnly/></label>;
  return <div className="cform">
    <div className="who"><span>Posting as</span>{out ? <><input id="cn" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" maxLength={NAME_MAX} aria-label="Your name" autoComplete="nickname"/>
      <small>No account needed · <a href={signIn}>Sign in</a></small></> : <b style={{ color: "var(--ink)" }}>{me === "checking" ? "…" : me.name}</b>}</div>
    <input className="t" id="ct" value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" maxLength={FORUM_TITLE.max} aria-label="Title"/>
    <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Body (optional)" aria-label="Body" maxLength={FORUM_BODY.max}/>
    <div className="row"><span className="lb">Flair (optional)</span>{FLAIR_PICK.map(k => <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{FLAIR[k]}</button>)}
      <PaddleTags paddles={paddles} tags={tags} setTags={setTags} max={1} placeholder="🏓 Tag a paddle (optional)"/>
      <span className="grow"/><button type="button" className="pill sm" onClick={reset}>Cancel</button><button type="button" className="pill sm pri" disabled={busy} onClick={send}>{busy ? "Posting…" : "Post"}</button>
      {msg && <span className="msg err" role="alert">{msg}</span>}</div>
  </div>;
}
