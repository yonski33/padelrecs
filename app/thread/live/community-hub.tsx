"use client";
// PickleballRecs community feed (/discussions) in the refreshed look (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02, prototype/index.html): hero, a quick composer (name, title, optional body, optional flair, one paddle), flair
// filters, newest first, no votes or sort tabs. Rows are the real community posts (forum-data.ts), all in the HTML; filters
// and "Load more posts" are client-side. Posts save through /api/forum (auto-checked, a clean post is live at once).
import { CW } from "../../../lib/thread/community-words";
import { useEffect, useMemo, useRef, useState } from "react";
import { KIND, memberHref, FORUM_TITLE, FORUM_BODY, type ForumKind } from "../../../lib/thread/forum";
import { NAME_MAX, NAME_MIN } from "../../../lib/thread/display-name";
import { useAccountState, signInHref } from "./use-account";
import { savedName, saveName } from "./name";
import { Av, FLAIR, FLAIR_FILTER, FLAIR_PICK, MoreMenu, PaddleTags, RULES, RepliesPill, TypePill, copyLink, plural, useToast, type TagPaddle } from "./community-ui";
import { niche } from "../../../lib/niche";
import { v4Site } from "../../../lib/thread/sites";
import { useOwner } from "./community-mod";
import { Editor } from "./editor";
import { plainText } from "../../../lib/thread/rich";
export { avOf, ini } from "./community-ui";

export type HubPost = { slug: string; flair: ForumKind | null; title: string; excerpt: string; who: string; ago: string; playsIt: boolean;
  paddle: { name: string; pic: string | null; href: string } | null; replies: number };
export type HubPaddle = { id: string; name: string; pic: string | null; href: string };
export type HubSide = { talked: { name: string; href: string; pic: string | null; note: string }[]; rankings: { label: string; href: string }[] };
const PAGE = 20;
/** The v4 discussions (owner handoff "pickleballrecs-discussions-handoff", 2026-12-05): "Talk paddles with real players",
 *  pill filters, each post its own card (type pill, tagged paddle card, replies pill, "···" menu), side boxes as cards. */
const V4 = v4Site(niche.id);
// The v4 head's verb: the sport sites play, RunningRecs runs, the gear and skin sites use (2026-12-05, "who actually play" read wrong on AudioRecs).
const DOES = niche.id === "running" ? "run" : ["skin", "coffee", "audio", "laptop", "keyboard", "monitor", "camera", "sleep"].includes(niche.id) ? "use them" : niche.id === "fragrance" ? "wear them" : "play";

export function CommunityHub({ posts, paddles, side }: { posts: HubPost[]; paddles: HubPaddle[]; side: HubSide }) {
  const [fl, setFl] = useState<ForumKind | "">(""), [q, setQ] = useState(""), [shownN, setShownN] = useState(PAGE), toast = useToast();
  const [mine, setMine] = useState<HubPost[]>([]), owner = useOwner();
  // "See all <paddle> posts" from a paddle page arrives with ?q=<paddle>, a post page's crumb with ?type=<kind>.
  useEffect(() => { const u = new URLSearchParams(location.search), w = u.get("q"), t = u.get("type") as ForumKind | null; if (w) setQ(w); if (t && t in KIND) setFl(t); }, []);
  const all = useMemo(() => [...mine, ...posts], [mine, posts]);
  const shown = useMemo(() => { const w = q.trim().toLowerCase();
    return all.filter(p => (!fl || p.flair === fl) && (!w || `${p.title} ${p.paddle?.name ?? ""}`.toLowerCase().includes(w))); }, [all, fl, q]);
  // Feed rows in the "Discussions Feed" look (owner file 2026-12-04): avatar column, name · time · type, a bold title, two
  // lines of the post, the tagged product, then replies and Share. One white card holds every row.
  const row = (p: HubPost, i: number) => { const href = p.slug ? `/discussions/${p.slug}` : undefined;
    return <article key={p.slug || `new-${i}`} className="post fd-post" hidden={i >= shownN}>
      <Av n={p.who}/>
      <div className="fd-b">
        <div className="meta"><b><a className="nm" href={memberHref(p.who)}>{p.who}</a></b>{p.playsIt && <span className="own">{CW.owns}</span>}<span className="dot">{p.ago}</span>
          {p.flair && <span className="dot fd-ty" style={{ color: KIND[p.flair].fg }}><i style={{ background: KIND[p.flair].fg }} aria-hidden="true"/>{FLAIR[p.flair]}</span>}</div>
        <h2>{href ? <a href={href}>{p.title}</a> : p.title}</h2>
        {p.excerpt && <p className="ex">{p.excerpt}</p>}
        {p.paddle && <div className="tags"><a className="pchip" href={p.paddle.href}>{p.paddle.pic ? <img src={p.paddle.pic} alt="" loading="lazy"/> : CW.icon}{p.paddle.name}</a></div>}
        <div className="acts"><a className="act fd-rp" href={href ? `${href}#replies` : "#"}><i aria-hidden="true"/>{`${p.replies ? plural(p.replies, "reply", "replies") : "Reply"}`}</a>
          {href && <button type="button" className="act" onClick={() => copyLink(href, toast.show)}>Share</button>}
          {owner && href && <a className="act mod" href={`${href}#mod`}>Moderate</a>}</div>
      </div>
    </article>; };
  const row4 = (p: HubPost, i: number) => { const href = p.slug ? `/discussions/${p.slug}` : undefined;
    return <article key={p.slug || `new-${i}`} className="d4-post" hidden={i >= shownN}>
      <Av n={p.who}/>
      <div className="d4-b">
        <div className="d4-meta"><a className="nm" href={memberHref(p.who)}>{p.who}</a>{p.playsIt && <span className="own">{CW.owns}</span>}<span>{p.ago}</span><TypePill k={p.flair}/></div>
        <h2>{href ? <a className="d4-go" href={href}>{p.title}</a> : p.title}</h2>
        {p.paddle && <a className="d4-pad" href={p.paddle.href}>{p.paddle.pic ? <img src={p.paddle.pic} alt="" loading="lazy"/> : <span className="ph0"/>}
          <span><b>{p.paddle.name}</b><small>{`See what ${CW.people} say →`}</small></span></a>}
        {p.excerpt && <p className="d4-ex">{p.excerpt}</p>}
        <div className="d4-acts"><RepliesPill n={p.replies} href={href ? `${href}${p.replies ? "#replies" : "#reply"}` : undefined}/>
          {href && p.replies > 0 && <a className="d4-reply" href={`${href}#reply`}>Reply</a>}
          {href && <MoreMenu items={[{ label: "Share", onClick: () => copyLink(href, toast.show) }, owner && { label: "Moderate", href: `${href}#mod` }]}/>}</div>
      </div>
    </article>; };
  if (V4) return <div className="cv"><div className="page fd d4">
    <main>
      <div className="d4-head"><h1>{"Talk "}<span className="mk">{CW.sport}</span>{` with real ${CW.people}`}</h1><p>{`Questions, tips and honest reviews from people who actually ${DOES}.`}</p></div>
      <Composer paddles={paddles} toast={toast.show} onPosted={p => { setMine(m => [p, ...m]); setFl(""); setQ(""); }}/>
      <div className="d4-tabs"><div className="d4-flt" role="group" aria-label="Filter by type">
        <button type="button" aria-pressed={!fl} onClick={() => { setFl(""); setShownN(PAGE); }}>All</button>
        {FLAIR_FILTER.map(k => <button key={k} type="button" aria-pressed={fl === k} onClick={() => { setFl(fl === k ? "" : k); setShownN(PAGE); }}>{FLAIR[k]}</button>)}</div>
        <span className="d4-sort">Sort: <b>Newest</b></span></div>
      {q && <p className="meta fd-q">{`Posts about “${q}”`} · <button type="button" className="act" onClick={() => setQ("")}>Show all</button></p>}
      <div id="feed" className="d4-list">{shown.length ? shown.map(row4) : <div className="d4-empty">{all.length ? "No posts here yet." : "Nothing here yet."} <a href="/discussions/new">Start a post</a></div>}</div>
      {shown.length > shownN && <div className="d4-moreb"><button type="button" onClick={() => setShownN(n => n + PAGE)}>Load more posts</button></div>}
    </main>
    <aside><div className="d4-side">
      {side.talked.length > 0 && <div className="d4-card"><h3>{`Most talked-about ${CW.items}`}</h3>{side.talked.map((d, i) => <a key={d.href} className="d4-talk" href={d.href}>
        <span className="n">{i + 1}</span>{d.pic ? <img src={d.pic} alt="" loading="lazy"/> : <span className="ph0"/>}<span className="t"><b>{d.name}</b><small><i aria-hidden="true"/>{d.note}</small></span></a>)}</div>}
      {side.rankings.length > 0 && <div className="d4-card"><h3>Rankings</h3><div className="d4-chips">{side.rankings.map(r => <a key={r.href} href={r.href}>{r.label}</a>)}</div></div>}
      <div className="d4-card d4-rules2"><h3>House rules</h3><ol>{RULES.map((r, i) => <li key={r}><b>{i + 1}</b><span>{r}</span></li>)}</ol></div>
    </div></aside>
  </div>{toast.node}</div>;
  const hi = CW.pinTitle.replace(/^New here\?\s*/, "");
  return <div className="cv"><div className="page fd">
    <main>
      <div className="fd-head"><h1>Discussions</h1><p>{CW.heroSub}</p></div>
      <Composer paddles={paddles} toast={toast.show} onPosted={p => { setMine(m => [p, ...m]); setFl(""); setQ(""); }}/>
      <div className="fd-tabs"><div className="flt" role="group" aria-label="Filter by type">
        <button type="button" className="fd-tab" aria-pressed={!fl} onClick={() => { setFl(""); setShownN(PAGE); }}>All</button>
        {FLAIR_FILTER.map(k => <button key={k} type="button" className="fd-tab" aria-pressed={fl === k} onClick={() => { setFl(fl === k ? "" : k); setShownN(PAGE); }}>{FLAIR[k]}</button>)}</div>
        <span className="fd-sort">Newest first</span></div>
      {q && <p className="meta fd-q">{`Posts about “${q}”`} · <button type="button" className="act" onClick={() => setQ("")}>Show all</button></p>}
      <a className="fd-new" href={`/discussions/new?type=discussion&t=${encodeURIComponent(CW.hiTitle)}`}><b>New here?</b>
        <span>{`${hi}: ${CW.pinSub.charAt(0).toLowerCase()}${CW.pinSub.slice(1)}.`}</span><u>Introduce yourself</u></a>
      <div id="feed" className="fd-list">{shown.length ? shown.map(row) : <div className="empty">{all.length ? "No posts here yet." : "Nothing here yet."} <a href="/discussions/new" style={{ textDecoration: "underline" }}>Start a post</a></div>}</div>
      {shown.length > shownN && <div className="more"><button type="button" className="pill" onClick={() => setShownN(n => n + PAGE)}>Load more posts</button></div>}
    </main>
    <aside><div className="side">
      {side.talked.length > 0 && <div className="fd-side"><h3>{`Most talked-about ${CW.items}`}</h3><div className="fd-box">{side.talked.map((d, i) => <a key={d.href} className="fd-talk" href={d.href}>
        <span className="n">{i + 1}</span>{d.pic ? <img src={d.pic} alt="" loading="lazy"/> : <span className="ph0"/>}<span className="t">{d.name}<small>{d.note}</small></span></a>)}</div></div>}
      {side.rankings.length > 0 && <div className="fd-side"><h3>Rankings</h3><div className="fd-rk">{side.rankings.map(r => <a key={r.href} href={r.href}>{r.label}</a>)}</div></div>}
      <div className="fd-rules"><h3>House rules</h3><ol>{RULES.map((r, i) => <li key={r}><b>{i + 1}</b><span>{r}</span></li>)}</ol></div>
    </div></aside>
  </div>{toast.node}</div>;
}

/** The feed's quick composer: a pill that opens into the short form (owner handoff: one paddle here, up to 3 on /discussions/new). */
function Composer({ paddles, toast, onPosted }: { paddles: TagPaddle[]; toast: (m: string) => void; onPosted: (p: HubPost) => void }) {
  const me = useAccountState(), out = me === null, token = useRef("");
  const [open, setOpen] = useState(false), [name, setName] = useState(""), [title, setTitle] = useState(""), [body, setBody] = useState("");
  const [kind, setKind] = useState<ForumKind | null>(null), [tags, setTags] = useState<TagPaddle[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const [signIn, setSignIn] = useState("/account"), [fl, setFl] = useState(false), [pt, setPt] = useState(false);
  useEffect(() => { setName(savedName()); setSignIn(signInHref()); }, []);
  const start = (k?: ForumKind) => { setOpen(true); if (k) setKind(k); if (!token.current) fetch("/api/forum?token=1", { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {});
    setTimeout(() => document.getElementById(out && !name ? "cn" : "ct")?.focus(), 0); };
  const reset = () => { setTitle(""); setBody(""); setKind(null); setTags([]); setMsg(""); setOpen(false); setFl(false); setPt(false); };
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
        onPosted({ slug: b.slug, flair: kind, title: title.trim(), excerpt: plainText(body.trim()), who: me && me !== "checking" ? me.name : name.trim(), ago: "just now", playsIt: false,
          paddle: p ? { name: p.name, pic: p.pic, href: p.href } : null, replies: 0 });
        reset(); toast("Posted"); return;
      }
      if (r.ok) { reset(); toast("Thanks! Your post shows once it's checked."); return; }
      setMsg(b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); }
  };
  if (!open) return <div className="composer fd-comp"><Av n={me && me !== "checking" ? me.name : name || "?"} md/>
    <input placeholder="Share a review, a tip or a question…" aria-label="Start a post" onFocus={() => start()} readOnly/>
    <span className="fd-ks">{(["review", "tip", "question"] as ForumKind[]).map(k => <button key={k} type="button" onClick={() => start(k)}>{KIND[k].label.replace(/^Player /, "").replace(/^./, c => c.toUpperCase())}</button>)}</span>
    <button type="button" className="fd-post-b" onClick={() => start()}>Post</button></div>;
  // v4 (owner 2026-12-05): the same Reddit-style form as /discussions/new, one white card.
  if (V4) return <div className="d4-card d4c">
    <div className="d4n-who">{out ? <><span>Posting as</span><input id="cn" value={name} onChange={e => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Your name" aria-label="Your name" autoComplete="nickname"/>
      <small>No account needed · <a href={signIn}>Sign in</a></small></> : <><span>Posting as</span><b>{me === "checking" ? "…" : me.name}</b></>}</div>
    <div className="d4n-title"><input id="ct" value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" maxLength={FORUM_TITLE.max} aria-label="Title"/></div>
    <div className="d4n-meta"><span>{CW.hint[kind ?? "question"]}</span><span>{`${title.length}/${FORUM_TITLE.max}`}</span></div>
    <div className="d4n-pills">
      <span className={`d4n-pill${kind ? " on" : ""}`}><button type="button" aria-expanded={fl} onClick={() => setFl(!fl)}>{kind ? FLAIR[kind] : "Add flair"}</button>
        {kind && <button type="button" className="x" aria-label="Remove flair" onClick={() => setKind(null)}>×</button>}</span>
      <button type="button" className={`d4n-pill${tags.length ? " on" : ""}`} aria-expanded={pt || tags.length > 0} onClick={() => setPt(!pt)}><span aria-hidden="true">{CW.icon}</span>{tags.length ? tags[0]!.name : `Tag a ${CW.item}`}</button>
    </div>
    {fl && <div className="d4n-flair" role="group" aria-label="Flair">{FLAIR_PICK.map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(kind === k ? null : k); setFl(false); }}>{FLAIR[k]}</button>)}</div>}
    {(pt || tags.length > 0) && <div className="d4n-pt"><PaddleTags paddles={paddles} tags={tags} setTags={setTags} max={1} placeholder={`Search ${CW.items}…`}/></div>}
    <Editor value={body} onChange={setBody} placeholder="Body text (optional)" bar="always" maxLength={FORUM_BODY.max} rows={4}/>
    {msg && <p className="err" role="alert" style={{ margin: 0, fontSize: 14 }}>{msg}</p>}
    <div className="d4n-foot"><button type="button" className="ed-btn" onClick={reset}>Cancel</button>
      <button type="button" className="ed-btn pri" disabled={busy} onClick={send}>{busy ? "Posting…" : "Post"}</button></div>
  </div>;
  return <div className="cform">
    <div className="who"><span>Posting as</span>{out ? <><input id="cn" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" maxLength={NAME_MAX} aria-label="Your name" autoComplete="nickname"/>
      <small>No account needed · <a href={signIn}>Sign in</a></small></> : <b style={{ color: "var(--ink)" }}>{me === "checking" ? "…" : me.name}</b>}</div>
    <input className="t" id="ct" value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" maxLength={FORUM_TITLE.max} aria-label="Title"/>
    <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Body (optional)" aria-label="Body" maxLength={FORUM_BODY.max}/>
    <div className="row"><span className="lb">Flair (optional)</span>{FLAIR_PICK.map(k => <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{FLAIR[k]}</button>)}
      <PaddleTags paddles={paddles} tags={tags} setTags={setTags} max={1} placeholder={`${CW.icon} Tag a ${CW.item} (optional)`}/>
      <span className="grow"/><button type="button" className="pill sm" onClick={reset}>Cancel</button><button type="button" className="pill sm pri" disabled={busy} onClick={send}>{busy ? "Posting…" : "Post"}</button>
      {msg && <span className="msg err" role="alert">{msg}</span>}</div>
  </div>;
}
