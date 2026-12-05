"use client";
// PickleballRecs community: start a post (/discussions/new) in the refreshed look (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02, prototype/newpost.html): your name (guests post under a name, remembered on the device), optional flair,
// title (6 to 120 characters, live counter), optional body, up to 3 paddles. Saves through /api/forum (db/forum-posts.ts:
// auto-checked, a clean post is live at once), then shows "Posted!" with a link to the post.
import { CW } from "../../../lib/thread/community-words";
import { useEffect, useRef, useState } from "react";
import { FORUM_BODY, FORUM_PADDLES_MAX, FORUM_TITLE, KIND, type ForumKind } from "../../../lib/thread/forum";
import { NAME_MAX, NAME_MIN } from "../../../lib/thread/display-name";
import { useAccountState, signInHref } from "./use-account";
import { savedName, saveName } from "./name";
import { FLAIR, FLAIR_PICK, PaddleTags, RULES, Rules, useToast, type TagPaddle } from "./community-ui";
import { Editor } from "./editor";
import { niche } from "../../../lib/niche";
import { v4Site } from "../../../lib/thread/sites";

/** The v4 new post (owner 2026-12-05: "more modern reddit style", with a name for guests): name line, a big title box with
 *  its counter, "Add flair" and "Tag rackets" pills, the body in the formatting editor, Cancel and Post. */
const V4 = v4Site(niche.id);
const TagIc = () => <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M3 10.6V4a1 1 0 0 1 1-1h6.6l6.4 6.4-7 7z"/><circle cx="7" cy="7" r="1.2"/></svg>;

export type NewPaddle = { id: string; slug: string; name: string; pic: string | null };
const HINT: Record<ForumKind, string> = CW.hint;

export function CommunityNew({ paddles }: { paddles: NewPaddle[] }) {
  const me = useAccountState(), token = useRef(""), toast = useToast(), out = me === null;
  const [kind, setKind] = useState<ForumKind | null>(null), [title, setTitle] = useState(""), [body, setBody] = useState(""), [tags, setTags] = useState<TagPaddle[]>([]);
  const [titleErr, setTitleErr] = useState(false), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [signIn, setSignIn] = useState("/account"), [name, setName] = useState("");
  const [done, setDone] = useState<{ slug: string | null; tagged: boolean } | null>(null), [fl, setFl] = useState(false), [pt, setPt] = useState(false);
  // ?paddle=<id or slug> (from a paddle page), ?t= a title, ?type= a flair: the proxy drops the query on the server.
  useEffect(() => { const u = new URLSearchParams(location.search), w = u.get("paddle"), t = u.get("t"), k = u.get("type") as ForumKind | null;
    const p = w ? paddles.find(x => x.id === w || x.slug === w) : undefined; if (p) setTags([p]); if (t) setTitle(t.slice(0, FORUM_TITLE.max)); if (k && k in KIND && k !== "deal") setKind(k); }, [paddles]);
  useEffect(() => { setName(savedName()); setSignIn(signInHref()); fetch("/api/forum?token=1", { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, []);
  const send = async () => {
    if (busy) return;
    if (out && name.trim().length < NAME_MIN) { document.getElementById("nn")?.focus(); toast.show("Add your name first"); return; }
    if (title.trim().length < FORUM_TITLE.min) { setTitleErr(true); document.getElementById("nt")?.focus(); return; }
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/forum", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim(), kind, rackets: tags.map(t => t.id), formToken: token.current, website: "", ...(out ? { name: name.trim() } : {}) }) });
      const b = await r.json().catch(() => ({})) as { status?: string; slug?: string; error?: string };
      if (r.ok && out) saveName(name);
      if (r.ok) { setDone({ slug: b.status === "live" && b.slug ? b.slug : null, tagged: tags.length > 0 }); window.scrollTo({ top: 0 }); return; }
      setMsg(b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); }
  };
  if (V4) return <div className="cv"><div className="page fd d4 d4n">
    <main>
      <div className="d4-crumbs">{"← "}<a href="/discussions">Discussions</a></div>
      <h1 className="d4n-h">Create a post</h1>
      {done ? <div className="d4-card d4n-done"><div className="ic" aria-hidden="true">✓</div><h2>Posted!</h2>
        <p>{done.slug ? (done.tagged ? `It’s live in the community and on the ${CW.item} pages you tagged.` : "It’s live in the community.") : "Thanks! It shows once it’s checked."}</p>
        <div className="d4n-foot" style={{ justifyContent: "center" }}>{done.slug && <a className="ed-btn pri" href={`/discussions/${done.slug}`}>See your post</a>}
          <a className="ed-btn" href="/discussions">Back to discussions</a></div></div>
      : <fieldset className="d4n-f" disabled={me === "checking"}>
        <div className="d4n-who">{out ? <><span>Posting as</span><input id="nn" value={name} onChange={e => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Your name" aria-label="Your name" autoComplete="nickname"/>
          <small>No account needed · <a href={signIn}>Sign in</a></small></> : me !== "checking" && <><span>Posting as</span><b>{me.name}</b><span className="mem">✓ Member</span></>}</div>
        <div className={`d4n-title${titleErr ? " err" : ""}`}><input id="nt" value={title} maxLength={FORUM_TITLE.max} placeholder="Title" aria-label="Title" aria-invalid={titleErr || undefined}
          onChange={e => { setTitle(e.target.value); if (e.target.value.trim().length >= FORUM_TITLE.min) setTitleErr(false); }}/></div>
        <div className="d4n-meta"><span className={titleErr ? "err" : undefined}>{titleErr ? "Add a title people can answer" : HINT[kind ?? "question"]}</span><span>{`${title.length}/${FORUM_TITLE.max}`}</span></div>
        <div className="d4n-pills">
          <span className={`d4n-pill${kind ? " on" : ""}`}><button type="button" aria-expanded={fl} onClick={() => setFl(!fl)}><TagIc/>{kind ? FLAIR[kind] : "Add flair"}</button>
            {kind && <button type="button" className="x" aria-label="Remove flair" onClick={() => setKind(null)}>×</button>}</span>
          <button type="button" className={`d4n-pill${tags.length ? " on" : ""}`} aria-expanded={pt || tags.length > 0} onClick={() => setPt(!pt)}><span aria-hidden="true">{CW.icon}</span>{tags.length ? `${tags.length} tagged` : `Tag ${CW.items}`}</button>
        </div>
        {fl && <div className="d4n-flair" role="group" aria-label="Flair">{FLAIR_PICK.map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(kind === k ? null : k); setFl(false); }}>{FLAIR[k]}</button>)}</div>}
        {(pt || tags.length > 0) && <div className="d4n-pt"><PaddleTags paddles={paddles} tags={tags} setTags={setTags} max={FORUM_PADDLES_MAX}
          placeholder={`Search ${Math.floor(paddles.length / 100) * 100 || paddles.length}+ ${CW.items} (up to ${FORUM_PADDLES_MAX})…`}/></div>}
        <Editor id="nb" value={body} onChange={setBody} placeholder="Body text (optional)" bar="always" maxLength={FORUM_BODY.max} rows={6}/>
        {msg && <p className="err" role="alert" style={{ margin: "10px 0 0", fontSize: 14 }}>{msg}</p>}
        <div className="d4n-foot"><small>Be kind. Posts that break the house rules are removed.</small>
          <a className="ed-btn" href="/discussions">Cancel</a>
          <button type="button" className="ed-btn pri" disabled={busy} onClick={send}>{busy ? "Posting…" : "Post"}</button></div>
      </fieldset>}
    </main>
    <aside><div className="d4-side">
      <div className="d4-card d4n-good"><h3>Good posts</h3><ul>{CW.goodPosts.map(g => <li key={g}>{g}</li>)}</ul></div>
      <div className="d4-card d4-rules2"><h3>House rules</h3><ol>{RULES.map((r, i) => <li key={r}><b>{i + 1}</b><span>{r}</span></li>)}</ol></div>
    </div></aside>
  </div>{toast.node}</div>;
  return <div className="cv"><div className="page">
    <main style={{ paddingTop: 0 }}>
      <div className="crumbs" style={{ paddingBottom: 0 }}><a href="/discussions">Discussions</a> › New post</div>
      <div className="nhero"><h1>Start a <span className="hl">post</span></h1><p>{CW.newSub}</p></div>
      <div className="panel">{done ? <div className="done2"><div className="ic" aria-hidden="true">✓</div><h2>Posted!</h2>
        <p>{done.slug ? (done.tagged ? `It’s live in the community and on the ${CW.item} pages you tagged.` : "It’s live in the community.") : "Thanks! It shows once it’s checked."}</p>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>{done.slug && <a className="pill pri" href={`/discussions/${done.slug}`}>See your post</a>}
          <a className="pill" href="/discussions">Back to discussions</a></div></div> : <fieldset disabled={me === "checking"} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        {out ? <div className="f"><label htmlFor="nn">Your name</label>
          <input id="nn" className="in" value={name} onChange={e => setName(e.target.value)} maxLength={NAME_MAX} placeholder="e.g. Hugo" autoComplete="nickname"/>
          <div className="hint"><span>No account needed. Have one? <a href={signIn}>Sign in</a> to post under your member name.</span></div></div>
          : me !== "checking" && <div className="f"><span className="lbl">Posting as</span><span style={{ fontSize: 15, fontWeight: 600 }}>{me.name}</span> <span className="mem">✓ Member</span></div>}
        <div className="f"><span className="lbl">Flair <small>(optional)</small></span><div className="chips">{FLAIR_PICK.map(k =>
          <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{FLAIR[k]}</button>)}</div></div>
        <div className="f"><label htmlFor="nt">Title</label>
          <input id="nt" className="in big" value={title} onChange={e => { setTitle(e.target.value); if (e.target.value.trim().length >= FORUM_TITLE.min) setTitleErr(false); }} maxLength={FORUM_TITLE.max}
            placeholder={HINT[kind ?? "question"]} aria-invalid={titleErr || undefined}/>
          <div className="hint"><span className="err">{titleErr ? "Add a title people can answer" : ""}</span><span>{`${title.length}/${FORUM_TITLE.max}`}</span></div></div>
        <div className="f"><label htmlFor="nb">Your post <small>(optional)</small></label>
          <textarea id="nb" value={body} onChange={e => setBody(e.target.value)} maxLength={FORUM_BODY.max}
            placeholder={CW.bodyHint}/></div>
        <div className="f"><span className="lbl">{CW.Items} <small>{`(optional, up to ${FORUM_PADDLES_MAX})`}</small></span>
          <PaddleTags paddles={paddles} tags={tags} setTags={setTags} max={FORUM_PADDLES_MAX} placeholder={`${CW.icon} Search ${Math.floor(paddles.length / 100) * 100 || paddles.length}+ ${CW.items}…`}/></div>
        {msg && <p className="err" role="alert" style={{ margin: "0 0 12px", fontSize: 14 }}>{msg}</p>}
        <div className="foot"><small>Be kind. Posts that break the house rules are removed.</small>
          <div className="btns"><a className="pill" href="/discussions" style={{ height: 42, padding: "0 22px", fontSize: 15, justifyContent: "center" }}>Cancel</a>
            <button type="button" className="pill pri" disabled={busy} onClick={send}>{busy ? "Posting…" : "Post"}</button></div></div>
      </fieldset>}</div>
    </main>
    <aside className="show-m"><div className="side">
      <div className="card"><h3>Good posts</h3><ul>{CW.goodPosts.map(g => <li key={g}>{g}</li>)}</ul></div>
      <Rules/>
    </div></aside>
  </div>{toast.node}</div>;
}
